
import { NextResponse } from "next/server";
import { getTicketSettings } from "@/lib/ticketing/settings";
import { getActivePhase } from "@/lib/ticketing/pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await getTicketSettings();

    const phase = getActivePhase(settings);

    if (!phase) {
      return NextResponse.json({
        success: true,
        bookingAvailable: false,
        message: "Ticket booking is currently unavailable",
        ticketAvailability: settings.ticketAvailability,
      });
    }

    return NextResponse.json({
      success: true,
      bookingAvailable: true,

      phase: {
        id: phase.id,
        name: phase.name,
      },

      ticketAvailability: settings.ticketAvailability,

      pricing: {
        single: phase.singlePrice,
        couple: phase.couplePrice,

        additional: {
          firstTicketPrice:
            phase.additional.firstTicketPrice,

          bulkTicketPrice:
            phase.additional.bulkTicketPrice,

          bulkStartsAt:
            phase.additional.bulkStartsAt,
        },
      },

      currency: settings.currency,
      updatedAt: settings.updatedAt,
    });
  } catch (error) {
    console.error("Pricing API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch ticket pricing",
      },
      { status: 500 }
    );
  }
}
