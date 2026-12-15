
import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";

import { getCollection } from "@/lib/ticketing/db";
import { getTicketSettings } from "@/lib/ticketing/settings";
import { calculateTicketPrice } from "@/lib/ticketing/pricing";
import { validateBooking } from "@/lib/ticketing/validation";
import { initializeBookingIndexes } from "@/lib/ticketing/booking";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Initialize indexes once per server instance.
let indexesPromise = null;

async function ensureIndexes() {
  if (!indexesPromise) {
    indexesPromise = initializeBookingIndexes().catch((error) => {
      indexesPromise = null;
      throw error;
    });
  }

  await indexesPromise;
}

// Standard API response
function respond(success, message, status, data = null, errors = null) {
  return NextResponse.json(
    {
      success,
      message,
      ...(data ? { data } : {}),
      ...(errors ? { errors } : {}),
    },
    { status }
  );
}

// Normalize mobile for duplicate checking.
function normalizeMobile(mobile) {
  return mobile.replace(/[\s-]/g, "");
}

// Generate unique booking ID.
function generateBookingId() {
  return `KAY-${new Date().getFullYear()}-${randomBytes(5)
    .toString("hex")
    .toUpperCase()}`;
}

// Format saved booking response.
function formatBooking(booking) {
  return {
    bookingId: booking.bookingId,
    ticketType: booking.tickets.type,
    baseQuantity: booking.tickets.baseQuantity,
    additionalQuantity: booking.tickets.additionalQuantity,
    totalQuantity: booking.tickets.totalQuantity,

    phase: booking.pricing.phase,

    priceBreakdown: {
      basePrice: booking.pricing.basePrice,
      additionalTotal: booking.pricing.additionalTotal,
      total: booking.pricing.total,
    },

    currency: booking.pricing.currency,
    paymentStatus: booking.paymentStatus,
    bookingStatus: booking.bookingStatus,
  };
}

export async function POST(request) {
  let idempotencyKey = null;

  try {
    // 1. Parse request body.
    let data;

    try {
      data = await request.json();
    } catch {
      return respond(false, "Invalid JSON request", 400);
    }

    idempotencyKey = data?.idempotencyKey;

    // 2. Validate customer details.
    const validation = validateBooking(data);

    if (!validation.valid) {
      return respond(
        false,
        "Please correct the booking details",
        400,
        null,
        validation.errors
      );
    }

    // 3. Initialize MongoDB indexes.
    await ensureIndexes();

    const bookings = await getCollection("bookings");

    // 4. Check if this request was already processed.
    const existingBooking = await bookings.findOne({
      idempotencyKey,
    });

    if (existingBooking) {
      return respond(
        true,
        "Booking already submitted",
        200,
        formatBooking(existingBooking)
      );
    }

    // 5. Fetch latest ticket settings.
    const settings = await getTicketSettings();

    if (!settings) {
      return respond(
        false,
        "Ticket settings are unavailable",
        503
      );
    }

    // 6. Calculate price on the server.
    let price;

    try {
      price = calculateTicketPrice({
        settings,
        ticketType: data.ticketType,
        additionalQuantity: data.additionalQuantity,
        now: new Date(),
      });
    } catch (error) {
      return respond(false, error.message, 409);
    }

    // 7. Calculate attendee quantities.
    const baseQuantity = data.ticketType === "couple" ? 2 : 1;

    const totalQuantity =
      baseQuantity + data.additionalQuantity;

    // 8. Duplicate detection.
    // Duplicates are flagged for admin review, not rejected.
    const mobileNormalized = normalizeMobile(
      data.mobile.trim()
    );

    const duplicateConditions = [
      { "customer.mobileNormalized": mobileNormalized },
    ];

    if (data.fingerprintId) {
      duplicateConditions.push({
        fingerprintId: data.fingerprintId,
      });
    }

    const previousBooking = await bookings.findOne(
      { $or: duplicateConditions },
      {
        projection: { bookingId: 1 },
      }
    );

    // 9. Create booking document.
    const now = new Date();

    const booking = {
      bookingId: generateBookingId(),
      idempotencyKey,

      customer: {
  fullName: data.fullName.trim(),
  email: data.email.trim().toLowerCase(),

  spouseName:
    data.ticketType === "couple"
      ? data.spouseName.trim()
      : null,

  mobile: data.mobile.trim(),
  mobileNormalized,

  city: data.city.trim(),
  state: data.state.trim(),

  clubName: data.clubName,
  coachName: data.coachName.trim(),
  memberType: data.memberType,
  level: data.level,
},

      tickets: {
        type: data.ticketType,
        baseQuantity,
        additionalQuantity: data.additionalQuantity,
        totalQuantity,
      },

      // Save historical pricing snapshot.
      pricing: {
        ...price,
        calculatedAt: now,
      },

      fingerprintId: data.fingerprintId || null,

      duplicateReviewRequired: Boolean(previousBooking),
      duplicateOf: previousBooking?.bookingId || null,

      paymentStatus: "unpaid",
      bookingStatus: "pending",

      createdAt: now,
      updatedAt: now,
    };

    // 10. Save booking.
    await bookings.insertOne(booking);

    // 11. Return confirmation.
    return respond(
      true,
      "Booking created successfully",
      201,
      formatBooking(booking)
    );

  } catch (error) {
    console.error("Booking API error:", error);

    // Handle concurrent duplicate submissions.
    if (error.code === 11000 && idempotencyKey) {
      try {
        const bookings = await getCollection("bookings");

        const existingBooking = await bookings.findOne({
          idempotencyKey,
        });

        if (existingBooking) {
          return respond(
            true,
            "Booking already submitted",
            200,
            formatBooking(existingBooking)
          );
        }
      } catch (lookupError) {
        console.error("Duplicate lookup error:", lookupError);
      }

      return respond(
        false,
        "Duplicate booking request",
        409
      );
    }

    return respond(
      false,
      "Internal server error. Please try again.",
      500
    );
  }
}
