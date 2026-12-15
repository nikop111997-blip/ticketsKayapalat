
import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";

import { getCollection } from "@/lib/ticketing/db";
import {
  getPayUConfig,
  generatePayUHash,
  formatPayUAmount,
} from "@/lib/ticketing/payu";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const { bookingId } = await request.json();

    if (
      typeof bookingId !== "string" ||
      !/^KAY-\d{4}-[A-F0-9]{10}$/.test(bookingId)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid booking ID" },
        { status: 400 }
      );
    }

    const bookings = await getCollection("bookings");
    const payments = await getCollection("payments");

    const booking = await bookings.findOne({ bookingId });

    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Booking not found" },
        { status: 404 }
      );
    }

    if (booking.paymentStatus === "paid") {
      return NextResponse.json(
        { success: false, message: "Booking is already paid" },
        { status: 409 }
      );
    }

    if (booking.bookingStatus === "cancelled") {
      return NextResponse.json(
        { success: false, message: "Booking is cancelled" },
        { status: 409 }
      );
    }

    // Do not create another payment while an earlier
    // attempt is still pending.
    const pendingPayment = await payments.findOne({
      bookingId,
      status: "initiated",
      expiresAt: { $gt: new Date() },
    });

    if (pendingPayment) {
      return NextResponse.json(
        {
          success: false,
          message: "A payment attempt is already active. Please retry after it expires.",
        },
        { status: 409 }
      );
    }

    const config = getPayUConfig();

    const txnid = `KAY${Date.now()}${randomBytes(5)
      .toString("hex")}`;

    const amount = formatPayUAmount(
      booking.pricing.total
    );

    const appUrl = process.env.NEXT_PUBLIC_APP_URL;

    if (!appUrl || !appUrl.startsWith("https://") &&
        process.env.PAYU_ENV === "production") {
      throw new Error("A valid HTTPS application URL is required");
    }

    const callbackUrl =
      `${appUrl.replace(/\/$/, "")}/api/payments/callback`;

    const params = {
      key: config.key,
      txnid,
      amount,
      productinfo: `Kayapalat Event Ticket - ${booking.bookingId}`,
      firstname: booking.customer.fullName,
      email: booking.customer.email,
      phone: booking.customer.mobile,
      surl: callbackUrl,
      furl: callbackUrl,
      udf1: booking.bookingId,
      udf2: "",
      udf3: "",
      udf4: "",
      udf5: "",
    };

    params.hash = generatePayUHash(
      params,
      config.salt
    );

    const now = new Date();

    await payments.insertOne({
      txnid,
      bookingId,
      amount: booking.pricing.total,
      currency: "INR",
      status: "initiated",
      provider: "payu",
      createdAt: now,
      expiresAt: new Date(now.getTime() + 30 * 60 * 1000),
      updatedAt: now,
    });

    return NextResponse.json({
      success: true,
      paymentUrl: config.paymentUrl,
      params,
    });

  } catch (error) {
    console.error("PayU initiation error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to initiate payment",
      },
      { status: 500 }
    );
  }
}
