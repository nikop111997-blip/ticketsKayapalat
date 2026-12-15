
import { NextResponse } from "next/server";
import { getCollection } from "@/lib/ticketing/db";
import { isAdminAuthenticated } from "@/lib/ticketing/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function errorResponse(message, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

export async function GET(request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return errorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(request.url);

    const search = (searchParams.get("search") || "").trim();
    const paymentStatus = searchParams.get("paymentStatus") || "";
    const bookingStatus = searchParams.get("bookingStatus") || "";
    const duplicateReview = searchParams.get("duplicateReview") || "";

    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit")) || 20)
    );

    const query = {};

    // Search
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");

      query.$or = [
        { bookingId: regex },
        { "customer.fullName": regex },
        { "customer.email": regex },
        { "customer.mobile": regex },
        { "customer.city": regex },
      ];
    }

    // Payment status filter
    const validPaymentStatuses = [
      "paid",
      "unpaid",
      "pending",
      "failed",
    ];

    if (paymentStatus && validPaymentStatuses.includes(paymentStatus)) {
      query.paymentStatus = paymentStatus;
    } else if (paymentStatus) {
      return errorResponse("Invalid payment status");
    }

    // Booking status filter
    const validBookingStatuses = [
      "pending",
      "confirmed",
      "cancelled",
    ];

    if (bookingStatus && validBookingStatuses.includes(bookingStatus)) {
      query.bookingStatus = bookingStatus;
    } else if (bookingStatus) {
      return errorResponse("Invalid booking status");
    }

    // Duplicate review filter
    const validDuplicateFilters = [
      "pending",
      "resolved",
      "all",
    ];

    if (
      duplicateReview &&
      !validDuplicateFilters.includes(duplicateReview)
    ) {
      return errorResponse("Invalid duplicate review filter");
    }

    if (duplicateReview === "pending") {
      query.duplicateReviewRequired = true;
      query.duplicateReviewResolvedAt = { $exists: false };
    }

    if (duplicateReview === "resolved") {
      query.duplicateReviewRequired = true;
      query.duplicateReviewResolvedAt = { $exists: true };
    }

    // Fetch bookings
    const bookings = await getCollection("bookings");

    const [total, results] = await Promise.all([
      bookings.countDocuments(query),

      bookings
        .find(query, {
          projection: {
            _id: 0,
            bookingId: 1,
            customer: 1,
            tickets: 1,
            pricing: 1,
            paymentStatus: 1,
            bookingStatus: 1,
            payment: 1,
            duplicateReviewRequired: 1,
            duplicateReviewResolvedAt: 1,
            createdAt: 1,
            updatedAt: 1,
            paidAt: 1,
            cancelledAt: 1,
          },
        })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
    ]);

    return NextResponse.json({
      success: true,
      data: results,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin bookings API error:", error);

    return errorResponse("Unable to fetch bookings", 500);
  }
}
