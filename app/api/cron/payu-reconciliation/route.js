
import { NextResponse } from "next/server";
import { getCollection } from "@/lib/ticketing/db";
import { verifyPayUTransaction } from "@/lib/ticketing/payu-verify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MIN_AGE_MINUTES = 15;
const BATCH_SIZE = 25;

function isAuthorized(request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  if (!secret || !authorization) return false;

  const expected = `Bearer ${secret}`;

  return (
    authorization.length === expected.length &&
    Buffer.from(authorization).equals(Buffer.from(expected))
  );
}

// PayU returns INR. Our payments collection stores paise.
function toPaise(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    return null;
  }

  return Math.round(amount * 100);
}

function normalizeStatus(result) {
  const value = String(
    result?.status || result?.unmappedStatus || ""
  )
    .trim()
    .toLowerCase();

  if (["success", "successful", "captured"].includes(value)) {
    return "success";
  }

  if (
    ["failure", "failed", "cancelled", "canceled"].includes(value)
  ) {
    return "failed";
  }

  if (["pending", "in progress", "initiated"].includes(value)) {
    return "pending";
  }

  return "unknown";
}

async function reconcilePayment(payment, payments, bookings) {
  const now = new Date();

  try {
    const booking = await bookings.findOne({
      bookingId: payment.bookingId,
    });

    if (!booking) {
      console.error("Reconciliation: booking not found", {
        txnid: payment.txnid,
        bookingId: payment.bookingId,
      });

      return {
        txnid: payment.txnid,
        result: "booking_not_found",
      };
    }

    // Already reconciled successfully.
    if (
      payment.status === "success" &&
      booking.paymentStatus === "paid"
    ) {
      return {
        txnid: payment.txnid,
        result: "already_reconciled",
      };
    }

    // Validate the amount saved when payment was initiated.
    const storedPaymentAmount = Number(payment.amount);
    const bookingAmountPaise = toPaise(booking.pricing?.total);

    if (
      !Number.isSafeInteger(storedPaymentAmount) ||
      storedPaymentAmount < 0 ||
      bookingAmountPaise === null ||
      storedPaymentAmount !== bookingAmountPaise
    ) {
      console.error("Reconciliation: stored amount mismatch", {
        txnid: payment.txnid,
        paymentAmountPaise: payment.amount,
        bookingAmountINR: booking.pricing?.total,
      });

      return {
        txnid: payment.txnid,
        result: "stored_amount_mismatch",
      };
    }

    // Verify directly with PayU.
    const verified = await verifyPayUTransaction(payment.txnid);
    const verifiedStatus = normalizeStatus(verified);

    if (verifiedStatus === "pending") {
      return {
        txnid: payment.txnid,
        result: "pending",
      };
    }

    if (verifiedStatus === "unknown") {
      console.error("Reconciliation: unknown PayU status", {
        txnid: payment.txnid,
        status: verified?.status,
        unmappedStatus: verified?.unmappedStatus,
      });

      return {
        txnid: payment.txnid,
        result: "unknown_status",
      };
    }

    // PayU's verified amount is INR, so convert it to paise.
    const verifiedAmountPaise = toPaise(verified.amount);

    if (
      verifiedAmountPaise === null ||
      verifiedAmountPaise !== storedPaymentAmount
    ) {
      console.error("Reconciliation: PayU amount mismatch", {
        txnid: payment.txnid,
        expectedPaise: storedPaymentAmount,
        verifiedINR: verified.amount,
        verifiedPaise: verifiedAmountPaise,
      });

      return {
        txnid: payment.txnid,
        result: "payu_amount_mismatch",
      };
    }

    if (verifiedStatus === "success") {
      // Update payment first. If the booking update fails,
      // this successful payment remains eligible for another run.
      await payments.updateOne(
        {
          _id: payment._id,
          status: {
            $in: ["initiated", "pending", "failed", "success"],
          },
        },
        {
          $set: {
            status: "success",
            mihpayid: verified.mihpayid || payment.mihpayid || null,
            mode: verified.mode || payment.mode || null,
            bankReference:
              verified.bankReference ||
              payment.bankReference ||
              null,
            verifiedAt: now,
            updatedAt: now,
          },
        }
      );

      // Never downgrade an already-paid booking.
      await bookings.updateOne(
        {
          bookingId: payment.bookingId,
          paymentStatus: { $ne: "paid" },
        },
        {
          $set: {
            paymentStatus: "paid",
            ...(booking.bookingStatus !== "cancelled"
              ? { bookingStatus: "confirmed" }
              : {}),
            paidAt: booking.paidAt || now,
            updatedAt: now,
            payment: {
              ...(booking.payment || {}),
              provider: "payu",
              txnid: payment.txnid,
              mihpayid: verified.mihpayid || null,
              mode: verified.mode || null,
              bankReference: verified.bankReference || null,
            },
          },
        }
      );

      return {
        txnid: payment.txnid,
        result: "success",
      };
    }

    if (verifiedStatus === "failed") {
      // A verified failure must never downgrade a successful payment.
      await payments.updateOne(
        {
          _id: payment._id,
          status: { $in: ["initiated", "pending", "failed"] },
        },
        {
          $set: {
            status: "failed",
            mihpayid: verified.mihpayid || payment.mihpayid || null,
            mode: verified.mode || payment.mode || null,
            bankReference:
              verified.bankReference ||
              payment.bankReference ||
              null,
            verifiedAt: now,
            updatedAt: now,
          },
        }
      );

      await bookings.updateOne(
        {
          bookingId: payment.bookingId,
          paymentStatus: { $ne: "paid" },
        },
        {
          $set: {
            paymentStatus: "failed",
            updatedAt: now,
          },
        }
      );

      return {
        txnid: payment.txnid,
        result: "failed",
      };
    }

    return {
      txnid: payment.txnid,
      result: "unknown_status",
    };
  } catch (error) {
    console.error("Reconciliation transaction error:", {
      txnid: payment.txnid,
      message: error.message,
    });

    return {
      txnid: payment.txnid,
      result: "error",
    };
  }
}

export async function GET(request) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const payments = await getCollection("payments");
    const bookings = await getCollection("bookings");

    const cutoff = new Date(
      Date.now() - MIN_AGE_MINUTES * 60 * 1000
    );

    const candidates = await payments
      .find({
        provider: "payu",
        status: {
          $in: ["initiated", "pending", "success"],
        },
        createdAt: { $lte: cutoff },
      })
      .sort({ createdAt: 1 })
      .limit(BATCH_SIZE)
      .toArray();

    const results = [];

    for (const payment of candidates) {
      results.push(
        await reconcilePayment(payment, payments, bookings)
      );
    }

    const summary = results.reduce((acc, item) => {
      acc[item.result] = (acc[item.result] || 0) + 1;
      return acc;
    }, {});

    return NextResponse.json({
      success: true,
      checked: results.length,
      summary,
      results,
      executedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("PayU reconciliation cron error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Reconciliation job failed.",
      },
      { status: 500 }
    );
  }
}
