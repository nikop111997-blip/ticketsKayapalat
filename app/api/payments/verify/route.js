
import { NextResponse } from "next/server";

import { getCollection } from "@/lib/ticketing/db";
import { verifyPayUTransaction } from "@/lib/ticketing/payu-verify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    // 1. Verify internal authorization.
    const secret = process.env.PAYMENT_VERIFY_SECRET;
    const authorization = request.headers.get("authorization");

    if (
      !secret ||
      authorization !== `Bearer ${secret}`
    ) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    // 2. Read transaction ID.
    const { txnid } = await request.json();

    if (
      typeof txnid !== "string" ||
      txnid.length < 10 ||
      txnid.length > 100
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid transaction ID" },
        { status: 400 }
      );
    }

    const payments = await getCollection("payments");
    const bookings = await getCollection("bookings");

    // 3. Find our payment attempt.
    const payment = await payments.findOne({ txnid });

    if (!payment) {
      return NextResponse.json(
        { success: false, message: "Payment not found" },
        { status: 404 }
      );
    }

    // 4. Ask PayU for the actual transaction status.
    const verified = await verifyPayUTransaction(txnid);

    // 5. Verify transaction identity and amount.
    if (
      verified.txnid !== txnid ||
      !Number.isFinite(verified.amount) ||
      Math.round(verified.amount * 100) !==
        Math.round(payment.amount * 100)
    ) {
      return NextResponse.json(
        { success: false, message: "PayU transaction mismatch" },
        { status: 400 }
      );
    }

    const booking = await bookings.findOne({
      bookingId: payment.bookingId,
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Booking not found" },
        { status: 404 }
      );
    }

    const now = new Date();

    let status;

    if (verified.status === "success") {
      status = "success";
    } else if (
      verified.status === "pending" ||
      verified.unmappedStatus === "pending"
    ) {
      status = "pending";
    } else if (verified.status === "failure") {
      status = "failed";
    } else {
      return NextResponse.json({
        success: true,
        message: "Payment status requires further review",
        status: "review",
      });
    }

    // 6. Never downgrade a successful payment.
    if (payment.status === "success") {
      return NextResponse.json({
        success: true,
        message: "Payment already verified",
        status: "success",
        bookingId: booking.bookingId,
      });
    }

    // 7. Update payment attempt.
    await payments.updateOne(
      {
        _id: payment._id,
        status: { $ne: "success" },
      },
      {
        $set: {
          status,
          mihpayid: verified.mihpayid || null,
          mode: verified.mode,
          bankReference: verified.bankReference,
          gatewayStatus: verified.status,
          gatewayResponse: verified.unmappedStatus,
          verifiedAt: now,
          updatedAt: now,
        },
      }
    );

    // 8. Update booking.
    if (status === "success") {
      if (booking.paymentStatus === "paid") {
        await payments.updateOne(
          { _id: payment._id },
          {
            $set: {
              duplicatePaymentReviewRequired: true,
              updatedAt: now,
            },
          }
        );
      } else {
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
                mihpayid: verified.mihpayid,
                mode: verified.mode,
                bankReference: verified.bankReference,
              },
            },
          }
        );
      }
    } else if (status === "pending") {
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
    } else {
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
    }

    return NextResponse.json({
      success: true,
      message: "Payment verification completed",
      bookingId: booking.bookingId,
      txnid,
      status,
    });

  } catch (error) {
    console.error("Payment verification error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to verify payment",
      },
      { status: 500 }
    );
  }
}
