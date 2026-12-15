
import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

import { getCollection } from "@/lib/ticketing/db";
import { getPayUConfig } from "@/lib/ticketing/payu";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sha512(value) {
  return createHash("sha512").update(value).digest("hex");
}

function safeCompareHash(expected, received) {
  if (
    typeof received !== "string" ||
    !/^[a-f0-9]{128}$/i.test(received)
  ) {
    return false;
  }

  const expectedBuffer = Buffer.from(expected, "hex");
  const receivedBuffer = Buffer.from(received, "hex");

  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

function verifyWebhookHash(payload, salt) {
  const fields = [
    salt,
    payload.status || "",
    "",
    "",
    "",
    "",
    "",
    payload.udf5 || "",
    payload.udf4 || "",
    payload.udf3 || "",
    payload.udf2 || "",
    payload.udf1 || "",
    payload.email || "",
    payload.firstname || "",
    payload.productinfo || "",
    payload.amount || "",
    payload.txnid || "",
    payload.key || "",
  ];

  let hashString = fields.join("|");

  // PayU additionalCharges reverse-hash support.
  if (payload.additionalCharges) {
    hashString = `${payload.additionalCharges}|${hashString}`;
  }

  const expectedHash = sha512(hashString);

  return safeCompareHash(expectedHash, payload.hash);
}

function money(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return null;

  return number.toFixed(2);
}

function response(success, message, status = 200) {
  return NextResponse.json(
    { success, message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(request) {
  try {
    const config = getPayUConfig();

    const formData = await request.formData();

    const payload = {};

    for (const [key, value] of formData.entries()) {
      if (typeof value === "string") {
        payload[key] = value.trim();
      }
    }

    const txnid = payload.txnid;
    const receivedKey = payload.key;
    const receivedHash = payload.hash;

    if (!txnid || !receivedKey || !receivedHash) {
      return response(false, "Missing payment details.", 400);
    }

    // Confirm that this notification belongs to our PayU merchant.
    if (receivedKey !== config.key) {
      return response(false, "Invalid merchant key.", 401);
    }

    // Verify PayU's reverse hash before processing anything.
    if (!verifyWebhookHash(payload, config.salt)) {
      console.error("PayU webhook: Invalid hash", { txnid });

      return response(false, "Invalid webhook signature.", 401);
    }

    const status = String(payload.status || "").toLowerCase();

    if (!["success", "failure", "pending"].includes(status)) {
      return response(true, "Unsupported payment status ignored.");
    }

    const payments = await getCollection("payments");
    const bookings = await getCollection("bookings");

    // Find the original payment attempt.
    const paymentRecord = await payments.findOne({
      txnid,
      provider: "payu",
    });

    if (!paymentRecord) {
      console.error("PayU webhook: Payment not found", { txnid });

      return response(false, "Payment transaction not found.", 404);
    }

    const bookingId = paymentRecord.bookingId;

    if (!bookingId) {
      return response(false, "Booking reference missing.", 400);
    }

    // udf1 was configured as the booking ID during payment initiation.
    if (payload.udf1 && payload.udf1 !== bookingId) {
      return response(false, "Booking reference mismatch.", 400);
    }

    const booking = await bookings.findOne({ bookingId });

    if (!booking) {
      return response(false, "Booking not found.", 404);
    }

    // Compare amounts in INR with two decimal places.
    const expectedAmount = money(paymentRecord.amount);
    const bookingAmount = money(booking.pricing?.total);
    const receivedAmount = money(payload.amount);

    if (
      !expectedAmount ||
      !bookingAmount ||
      !receivedAmount ||
      expectedAmount !== receivedAmount ||
      bookingAmount !== receivedAmount
    ) {
      console.error("PayU webhook: Amount mismatch", {
        txnid,
        bookingId,
      });

      return response(false, "Payment amount mismatch.", 400);
    }

    // Never downgrade a previously successful payment.
    const effectiveStatus =
      paymentRecord.status === "success" ? "success" : status;

    const now = new Date();

    const paymentDetails = {
      provider: "payu",
      txnid,
      mihpayid: payload.mihpayid || paymentRecord.mihpayid || null,
      mode: payload.mode || null,
      bankReference:
        payload.bank_ref_num ||
        payload.bank_ref_no ||
        null,
    };

    // Update the payment record first.
    await payments.updateOne(
      { _id: paymentRecord._id },
      {
        $set: {
          status: effectiveStatus,
          mihpayid:
            paymentDetails.mihpayid || paymentRecord.mihpayid,
          mode: paymentDetails.mode || paymentRecord.mode,
          bankReference:
            paymentDetails.bankReference ||
            paymentRecord.bankReference ||
            null,
          webhookReceivedAt: now,
          webhookStatus: status,
          updatedAt: now,
        },
      }
    );

    // Update the booking without ever downgrading a paid booking.
    if (effectiveStatus === "success") {
      await bookings.updateOne(
        {
          bookingId,
          paymentStatus: { $ne: "paid" },
        },
        {
          $set: {
            paymentStatus: "paid",
            bookingStatus: "confirmed",
            payment: paymentDetails,
            paidAt: now,
            updatedAt: now,
          },
        }
      );

      // Also repair a previous partial update if the payment was
      // already successful but the booking was not updated.
      const refreshedBooking = await bookings.findOne({ bookingId });

      if (!refreshedBooking || refreshedBooking.paymentStatus !== "paid") {
        throw new Error("Payment succeeded but booking update failed.");
      }
    } else if (effectiveStatus === "pending") {
      await bookings.updateOne(
        {
          bookingId,
          paymentStatus: { $ne: "paid" },
        },
        {
          $set: {
            paymentStatus: "pending",
            updatedAt: now,
          },
        }
      );
    } else if (effectiveStatus === "failure") {
      await bookings.updateOne(
        {
          bookingId,
          paymentStatus: { $nin: ["paid"] },
        },
        {
          $set: {
            paymentStatus: "failed",
            updatedAt: now,
          },
        }
      );
    }

    return response(true, "Webhook processed successfully.");
  } catch (error) {
    console.error("PayU webhook processing error:", error.message);

    // Non-2xx tells PayU that processing failed and may be retried.
    return response(false, "Webhook processing failed.", 500);
  }
}
