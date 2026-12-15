
import { NextResponse } from "next/server";
import { getCollection } from "@/lib/ticketing/db";
import { isAdminAuthenticated } from "@/lib/ticketing/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(message, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

export async function PATCH(request, { params }) {
  try {
    if (!(await isAdminAuthenticated())) {
      return errorResponse("Unauthorized.", 401);
    }

    const { bookingId } = await params;

    if (
      typeof bookingId !== "string" ||
      !/^KAY-\d{4}-[A-F0-9]{10}$/i.test(bookingId)
    ) {
      return errorResponse("Invalid booking ID.");
    }

    const body = await request.json();
    const action = body?.action;

    const bookings = await getCollection("bookings");

    const booking = await bookings.findOne({ bookingId });

    if (!booking) {
      return errorResponse("Booking not found.", 404);
    }

    const now = new Date();
    let update = null;
    let message = "";

    if (action === "confirm") {
      if (booking.paymentStatus !== "paid") {
        return errorResponse(
          "Only paid bookings can be confirmed."
        );
      }

      if (booking.bookingStatus === "cancelled") {
        return errorResponse(
          "A cancelled booking cannot be confirmed. Review it separately."
        );
      }

      if (booking.bookingStatus === "confirmed") {
        return errorResponse("Booking is already confirmed.");
      }

      update = {
        $set: {
          bookingStatus: "confirmed",
          updatedAt: now,
        },
      };

      message = "Booking confirmed successfully.";
    } else if (action === "cancel") {
      if (booking.paymentStatus === "paid") {
        return errorResponse(
          "This booking has a successful payment. Use the refund workflow before cancelling it."
        );
      }

      if (booking.bookingStatus === "cancelled") {
        return errorResponse("Booking is already cancelled.");
      }

      update = {
        $set: {
          bookingStatus: "cancelled",
          cancelledAt: now,
          updatedAt: now,
        },
      };

      message = "Booking cancelled successfully.";
    } else if (action === "resolve_duplicate") {
      if (!booking.duplicateReviewRequired) {
        return errorResponse(
          "This booking is not flagged for duplicate review."
        );
      }

      if (booking.duplicateReviewResolvedAt) {
        return errorResponse(
          "Duplicate review has already been resolved."
        );
      }

      update = {
        $set: {
          duplicateReviewResolvedAt: now,
          updatedAt: now,
        },
      };

      message = "Duplicate review marked as resolved.";
    } else {
      return errorResponse("Invalid booking action.");
    }

    const result = await bookings.updateOne(
      {
        _id: booking._id,
        bookingStatus: booking.bookingStatus,
        paymentStatus: booking.paymentStatus,
        ...(action === "resolve_duplicate"
          ? {
              duplicateReviewRequired: true,
              duplicateReviewResolvedAt: { $exists: false },
            }
          : {}),
      },
      update
    );

    if (result.modifiedCount !== 1) {
      return errorResponse(
        "Booking was changed by another request. Refresh and try again.",
        409
      );
    }

    const updatedBooking = await bookings.findOne(
      { _id: booking._id },
      {
        projection: {
          bookingId: 1,
          bookingStatus: 1,
          paymentStatus: 1,
          duplicateReviewRequired: 1,
          duplicateReviewResolvedAt: 1,
          cancelledAt: 1,
          updatedAt: 1,
        },
      }
    );

    return NextResponse.json({
      success: true,
      message,
      data: updatedBooking,
    });
  } catch (error) {
    console.error("Admin booking operation error:", error);
    return errorResponse("Unable to update booking.", 500);
  }
}
