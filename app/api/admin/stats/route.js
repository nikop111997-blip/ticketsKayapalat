
import { NextResponse } from "next/server";
import { getCollection } from "@/lib/ticketing/db";
import { isAdminAuthenticated } from "@/lib/ticketing/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const bookings = await getCollection("bookings");

    const [
      totalBookings,
      paidBookings,
      unpaidBookings,
      pendingBookings,
      confirmedBookings,
      cancelledBookings,
      revenueResult,
      attendeeResult,
      recentBookings,
      paymentMethods,
    ] = await Promise.all([
      bookings.countDocuments({}),
      bookings.countDocuments({ paymentStatus: "paid" }),
      bookings.countDocuments({ paymentStatus: "unpaid" }),
      bookings.countDocuments({ paymentStatus: "pending" }),
      bookings.countDocuments({ bookingStatus: "confirmed" }),
      bookings.countDocuments({ bookingStatus: "cancelled" }),

      bookings.aggregate([
        { $match: { paymentStatus: "paid" } },
        {
          $group: {
            _id: null,
            total: { $sum: "$pricing.total" },
          },
        },
      ]).toArray(),

      bookings.aggregate([
        { $match: { paymentStatus: "paid" } },
        {
          $group: {
            _id: null,
            total: { $sum: "$tickets.totalQuantity" },
          },
        },
      ]).toArray(),

      bookings.find(
        {},
        {
          projection: {
            bookingId: 1,
            customer: 1,
            tickets: 1,
            pricing: 1,
            paymentStatus: 1,
            bookingStatus: 1,
            createdAt: 1,
          },
        }
      )
        .sort({ createdAt: -1 })
        .limit(8)
        .toArray(),

      bookings.aggregate([
        { $match: { paymentStatus: "paid" } },
        {
          $group: {
            _id: "$payment.mode",
            count: { $sum: 1 },
          },
        },
      ]).toArray(),
    ]);

    return NextResponse.json({
      success: true,
      stats: {
        totalBookings,
        paidBookings,
        unpaidBookings,
        pendingBookings,
        confirmedBookings,
        cancelledBookings,
        totalRevenue: revenueResult[0]?.total || 0,
        totalAttendees: attendeeResult[0]?.total || 0,
      },
      paymentMethods: paymentMethods.map((item) => ({
        mode: item._id || "Unknown",
        count: item.count,
      })),
      recentBookings,
    });
  } catch (error) {
    console.error("Admin stats error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load dashboard statistics" },
      { status: 500 }
    );
  }
}
