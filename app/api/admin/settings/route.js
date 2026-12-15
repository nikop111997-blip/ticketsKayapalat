
import { NextResponse } from "next/server";
import { getCollection } from "@/lib/ticketing/db";
import { isAdminAuthenticated } from "@/lib/ticketing/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SETTINGS_ID = "kayapalat_event_configuration";

const DEFAULT_SETTINGS = {
  eventName: "Kayapalat Academy June 2027",
  eventDate: "",
  eventTime: "",
  venue: "",
  venueAddress: "",
  bookingEnabled: true,
  bookingPausedMessage: "Online bookings are temporarily closed. Please contact the event team.",
};

function responseError(message, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

function validateSettings(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Invalid settings data.");
  }

  const fields = [
    "eventName",
    "eventDate",
    "eventTime",
    "venue",
    "venueAddress",
    "bookingPausedMessage",
  ];

  const values = {};

  for (const field of fields) {
    if (typeof body[field] !== "string") {
      throw new Error(`Invalid ${field}.`);
    }

    values[field] = body[field].trim();
  }

  if (!values.eventName || values.eventName.length > 150) {
    throw new Error("Event name is required and must be under 150 characters.");
  }

  if (values.eventDate && !/^\d{4}-\d{2}-\d{2}$/.test(values.eventDate)) {
    throw new Error("Invalid event date.");
  }

  if (
    values.eventTime &&
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(values.eventTime)
  ) {
    throw new Error("Invalid event time.");
  }

  if (values.venue.length > 150) {
    throw new Error("Venue name is too long.");
  }

  if (values.venueAddress.length > 500) {
    throw new Error("Venue address is too long.");
  }

  if (values.bookingPausedMessage.length > 500) {
    throw new Error("Booking message must be under 500 characters.");
  }

  if (typeof body.bookingEnabled !== "boolean") {
    throw new Error("Invalid booking availability setting.");
  }

  return {
    ...values,
    bookingEnabled: body.bookingEnabled,
  };
}

async function getSettingsCollection() {
  return getCollection("eventSettings");
}

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return responseError("Unauthorized.", 401);
    }

    const collection = await getSettingsCollection();

    const settings = await collection.findOneAndUpdate(
      { _id: SETTINGS_ID },
      {
        $setOnInsert: {
          ...DEFAULT_SETTINGS,
          createdAt: new Date(),
        },
      },
      {
        upsert: true,
        returnDocument: "after",
      }
    );

    return NextResponse.json({
      success: true,
      data: {
        ...DEFAULT_SETTINGS,
        ...settings,
      },
    });
  } catch (error) {
    console.error("Admin settings GET error:", error);
    return responseError("Unable to load event settings.", 500);
  }
}

export async function PATCH(request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return responseError("Unauthorized.", 401);
    }

    const body = await request.json();
    const updates = validateSettings(body);
    const collection = await getSettingsCollection();

    await collection.updateOne(
      { _id: SETTINGS_ID },
      {
        $set: {
          ...updates,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );

    const settings = await collection.findOne({
      _id: SETTINGS_ID,
    });

    return NextResponse.json({
      success: true,
      message: "Event settings saved successfully.",
      data: {
        ...DEFAULT_SETTINGS,
        ...settings,
      },
    });
  } catch (error) {
    console.error("Admin settings PATCH error:", error);
    return responseError(error.message || "Unable to save settings.", 400);
  }
}
