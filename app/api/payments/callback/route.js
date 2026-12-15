
import { NextResponse } from "next/server";

import { getCollection } from "@/lib/ticketing/db";
import {
  getPayUConfig,
  verifyPayUResponse,
} from "@/lib/ticketing/payu";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function redirectToBooking(path, bookingId, status) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_APP_URL is not configured");
  }

  const url = new URL(path, baseUrl);
  url.searchParams.set("bookingId", bookingId);

  if (status) {
    url.searchParams.set("status", status);
  }

  return NextResponse.redirect(url, 303);
}

function isAmountMatching(receivedAmount, expectedAmount) {
  const received = Number(receivedAmount);

  if (!Number.isFinite(received) || received <= 0) {
    return false;
  }

  return (
    Math.round(received * 100) ===
    Math.round(expectedAmount * 100)
  );
}

export async function POST(request) {
  try {
    // 1. Read PayU callback.
    const formData = await request.formData();
    const response = Object.fromEntries(formData.entries());

    const config = getPayUConfig();

    // 2. Verify response hash.
    if (!verifyPayUResponse(response, config.salt)) {
      console.error("PayU callback: Invalid response hash");

      return NextResponse.json(
        { success: false, message: "Invalid payment response" },
        { status: 400 }
      );
    }

    // 3. Verify merchant key.
    if (response.key !== config.key) {
      return NextResponse.json(
        { success: false, message: "Invalid merchant key" },
        { status: 400 }
      );
    }

    const txnid = response.txnid;

    if (!txnid || typeof txnid !== "string") {
      return NextResponse.json(
        { success: false, message: "Invalid transaction ID" },
        { status: 400 }
      );
    }

    const bookings = await getCollection("bookings");
    const payments = await getCollection("payments");

    // 4. Find payment attempt.
    const payment = await payments.findOne({ txnid });

    if (!payment) {
      return NextResponse.json(
        { success: false, message: "Payment transaction not found" },
        { status: 404 }
      );
    }

    // 5. Find associated booking.
    const booking = await bookings.findOne({
      bookingId: payment.bookingId,
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Booking not found" },
        { status: 404 }
      );
    }

    // 6. Verify transaction details.
    const expectedProductInfo =
      `Kayapalat Event Ticket - ${booking.bookingId}`;

    const validTransaction =
      isAmountMatching(response.amount, payment.amount) &&
      response.udf1 === booking.bookingId &&
      response.productinfo === expectedProductInfo &&
      response.email?.toLowerCase() ===
        booking.customer.email?.toLowerCase();

    if (!validTransaction) {
      console.error("PayU callback: Transaction mismatch", {
        txnid,
        bookingId: booking.bookingId,
      });

      return NextResponse.json(
        { success: false, message: "Payment details mismatch" },
        { status: 400 }
      );
    }

    // 7. Normalize gateway status.
    const gatewayStatus = response.status?.toLowerCase();

    let paymentStatus;

    if (gatewayStatus === "success") {
      paymentStatus = "success";
    } else if (gatewayStatus === "pending") {
      paymentStatus = "pending";
    } else if (gatewayStatus === "failure") {
      paymentStatus = "failed";
    } else {
      console.error("Unknown PayU status:", gatewayStatus);

      return NextResponse.json(
        { success: false, message: "Unknown payment status" },
        { status: 400 }
      );
    }

    const now = new Date();

    // 8. Handle already successful payment callbacks.
    if (payment.status === "success") {
      if (paymentStatus === "success") {
        return redirectToBooking(
          "/booking/success",
          booking.bookingId,
          "success"
        );
      }

      // Never downgrade a successful transaction.
      return redirectToBooking(
        "/booking/success",
        booking.bookingId,
        "success"
      );
    }

    // 9. Only allow processing initiated/pending attempts.
    const paymentResult = await payments.updateOne(
      {
        _id: payment._id,
        status: { $in: ["initiated", "pending"] },
      },
      {
        $set: {
          status: paymentStatus,
          gatewayStatus: response.status,
          gatewayResponse: response.unmappedstatus || null,

          mihpayid: response.mihpayid || null,
          mode: response.mode || null,
          bankReference: response.bank_ref_num || null,

          paidAt:
            paymentStatus === "success" ? now : null,

          updatedAt: now,
        },
      }
    );

    // Another callback may have processed this transaction.
    if (paymentResult.modifiedCount !== 1) {
      const latestPayment = await payments.findOne({
        _id: payment._id,
      });

      if (latestPayment?.status === "success") {
        return redirectToBooking(
          "/booking/success",
          booking.bookingId,
          "success"
        );
      }

      return redirectToBooking(
        latestPayment?.status === "pending"
          ? "/booking/success"
          : "/booking/failed",
        booking.bookingId,
        latestPayment?.status
      );
    }

    // 10. Update booking according to payment status.
    if (paymentStatus === "success") {
      if (booking.paymentStatus !== "paid") {
        await bookings.updateOne(
          {
            bookingId: booking.bookingId,
            paymentStatus: { $ne: "paid" },
          },
          {
            $set: {
              paymentStatus: "paid",
              bookingStatus: "confirmed",

              paidAt: now,
              updatedAt: now,

              payment: {
                provider: "payu",
                txnid,
                mihpayid: response.mihpayid || null,
                mode: response.mode || null,
                bankReference: response.bank_ref_num || null,
              },
            },
          }
        );
      } else {
        // Another payment attempt may already have paid
        // this booking. Flag possible duplicate payment.
        await payments.updateOne(
          { _id: payment._id },
          {
            $set: {
              duplicatePaymentReviewRequired: true,
              updatedAt: now,
            },
          }
        );
      }

      return redirectToBooking(
        "/booking/success",
        booking.bookingId,
        "success"
      );
    }

    if (paymentStatus === "pending") {
      await bookings.updateOne(
        {
          bookingId: booking.bookingId,
          paymentStatus: { $nin: ["paid", "pending"] },
        },
        {
          $set: {
            paymentStatus: "pending",
            updatedAt: now,
          },
        }
      );

      return redirectToBooking(
        "/booking/success",
        booking.bookingId,
        "pending"
      );
    }

    // Failed payment.
    // Don't mark the booking failed if another attempt
    // has already successfully paid it.
    await bookings.updateOne(
      {
        bookingId: booking.bookingId,
        paymentStatus: { $nin: ["paid", "pending"] },
      },
      {
        $set: {
          paymentStatus: "failed",
          updatedAt: now,
        },
      }
    );

    return redirectToBooking(
      "/booking/failed",
      booking.bookingId,
      "failed"
    );

  } catch (error) {
    console.error("PayU callback error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Payment verification failed",
      },
      { status: 500 }
    );
  }
}
