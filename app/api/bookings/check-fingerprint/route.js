
import { NextResponse } from "next/server";
import { getCollection } from "@/lib/ticketing/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json();
    const fingerprintId = body?.fingerprintId;

    if (
      typeof fingerprintId !== "string" ||
      !/^[a-f0-9]{32}$/i.test(fingerprintId)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid fingerprint ID",
        },
        { status: 400 }
      );
    }

    const bookings = await getCollection("bookings");

    // Find the latest successfully paid booking for this fingerprint.
    const booking = await bookings.findOne(
      {
        fingerprintId,
        paymentStatus: "paid",
      },
      {
        sort: { createdAt: -1 },
        projection: {
          bookingId: 1,
          tickets: 1,
          pricing: 1,
          paymentStatus: 1,
          bookingStatus: 1,
          createdAt: 1,
          paidAt: 1,
        },
      }
    );

    if (!booking) {
      return NextResponse.json({
        success: true,
        hasPaidBooking: false,
      });
    }

    return NextResponse.json({
      success: true,
      hasPaidBooking: true,
      booking: {
        bookingId: booking.bookingId,
        ticketType: booking.tickets?.type,
        baseQuantity: booking.tickets?.baseQuantity,
        additionalQuantity: booking.tickets?.additionalQuantity,
        totalQuantity: booking.tickets?.totalQuantity,
        amount: booking.pricing?.total,
        currency: booking.pricing?.currency || "INR",
        phase: booking.pricing?.phase?.name,
        paymentStatus: booking.paymentStatus,
        bookingStatus: booking.bookingStatus,
        bookingDate: booking.createdAt,
        paidAt: booking.paidAt || null,
      },
    });
  } catch (error) {
    console.error("Fingerprint booking check error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to check previous booking",
      },
      { status: 500 }
    );
  }
}
