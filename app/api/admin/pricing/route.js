
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/ticketing/admin-auth";
import { getTicketSettings, updateTicketSettings } from "@/lib/ticketing/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PHASE_IDS = ["super_early_bird", "early_bird", "regular"];

function jsonError(message, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

function validPrice(value) {
  return Number.isInteger(value) && value >= 0 && value <= 1000000;
}

function validateAndBuildUpdates(body, currentSettings) {
  if (!body || typeof body !== "object") {
    throw new Error("Invalid request body.");
  }

  const currentPhases = currentSettings.phases || [];
  const submittedPhases = body.phases;

  if (!Array.isArray(submittedPhases) || submittedPhases.length !== currentPhases.length) {
    throw new Error("Invalid pricing phases.");
  }

  const phases = currentPhases.map((current) => {
    const submitted = submittedPhases.find((item) => item?.id === current.id);

    if (!submitted) {
      throw new Error(`Missing pricing phase: ${current.id}`);
    }

    const singlePrice = Number(submitted.singlePrice);
    const couplePrice = Number(submitted.couplePrice);
    const firstTicketPrice = Number(submitted.additional?.firstTicketPrice);
    const bulkTicketPrice = Number(submitted.additional?.bulkTicketPrice);
    const bulkStartsAt = Number(submitted.additional?.bulkStartsAt);

    if (
      !validPrice(singlePrice) ||
      !validPrice(couplePrice) ||
      !validPrice(firstTicketPrice) ||
      !validPrice(bulkTicketPrice)
    ) {
      throw new Error(`Invalid prices in ${current.name}. Use whole numbers from ₹0 to ₹10,00,000.`);
    }

    if (!Number.isInteger(bulkStartsAt) || bulkStartsAt < 2 || bulkStartsAt > 20) {
      throw new Error(`Bulk pricing threshold in ${current.name} must be between 2 and 20.`);
    }

    const startAt = submitted.startAt === "" ? null : submitted.startAt;
    const endAt = submitted.endAt === "" ? null : submitted.endAt;

    if (startAt !== null && (!startAt || Number.isNaN(Date.parse(startAt)))) {
      throw new Error(`Invalid start date in ${current.name}.`);
    }

    if (endAt !== null && (!endAt || Number.isNaN(Date.parse(endAt)))) {
      throw new Error(`Invalid end date in ${current.name}.`);
    }

    if (startAt && endAt && Date.parse(endAt) <= Date.parse(startAt)) {
      throw new Error(`End date must be after start date in ${current.name}.`);
    }

    return {
      ...current,
      enabled: Boolean(submitted.enabled),
      startAt,
      endAt,
      singlePrice,
      couplePrice,
      additional: {
        ...current.additional,
        firstTicketPrice,
        bulkTicketPrice,
        bulkStartsAt,
      },
    };
  });

  const ticketAvailability = body.ticketAvailability;

  if (!ticketAvailability || typeof ticketAvailability !== "object") {
    throw new Error("Ticket availability is required.");
  }

  for (const key of ["single", "couple", "additional"]) {
    if (typeof ticketAvailability[key] !== "boolean") {
      throw new Error(`Invalid availability setting: ${key}.`);
    }
  }

  const activePhaseId = body.activePhaseId ?? null;

  if (
    activePhaseId !== null &&
    (!PHASE_IDS.includes(activePhaseId) ||
      !phases.some((phase) => phase.id === activePhaseId && phase.enabled))
  ) {
    throw new Error("Select an enabled pricing phase.");
  }

  return {
    phases,
    ticketAvailability: {
      single: ticketAvailability.single,
      couple: ticketAvailability.couple,
      additional: ticketAvailability.additional,
    },
    activePhaseId,
  };
}

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return jsonError("Unauthorized.", 401);
    }

    const settings = await getTicketSettings();

    return NextResponse.json({
      success: true,
      data: settings,
    });
  } catch (error) {
    console.error("Admin pricing GET error:", error);
    return jsonError("Unable to load pricing settings.", 500);
  }
}

export async function PATCH(request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return jsonError("Unauthorized.", 401);
    }

    const body = await request.json();
    const currentSettings = await getTicketSettings();
    const updates = validateAndBuildUpdates(body, currentSettings);

    const settings = await updateTicketSettings(updates);

    return NextResponse.json({
      success: true,
      message: "Pricing settings saved successfully.",
      data: settings,
    });
  } catch (error) {
    console.error("Admin pricing PATCH error:", error);
    return jsonError(error.message || "Unable to save pricing settings.", 400);
  }
}
