
export const DEFAULT_TICKET_SETTINGS = {
  currency: "INR",
  timezone: "Asia/Kolkata",

  activePhaseId: null,

  phases: [
    {
      id: "super_early_bird",
      name: "Super Early Bird",
      enabled: true,
      activationMode: "scheduled",

      startAt: "2026-12-17T00:00:00+05:30",
      endAt: "2026-12-19T00:00:00+05:30",

      singlePrice: 3000,
      couplePrice: 5000,

      additional: {
        firstTicketPrice: 3000,
        bulkTicketPrice: 2500,
        bulkStartsAt: 2,
      },
    },

    {
      id: "early_bird",
      name: "Early Bird",
      enabled: true,
      activationMode: "scheduled",

      startAt: "2026-12-19T00:01:00+05:30",
      endAt: null,

      singlePrice: 3500,
      couplePrice: 6000,

      additional: {
        firstTicketPrice: 3500,
        bulkTicketPrice: 3000,
        bulkStartsAt: 2,
      },
    },

    {
      id: "regular",
      name: "Regular Price",
      enabled: true,
      activationMode: "manual",

      startAt: null,
      endAt: null,

      singlePrice: 4000,
      couplePrice: 7000,

      additional: {
        firstTicketPrice: 4000,
        bulkTicketPrice: 3500,
        bulkStartsAt: 2,
      },
    },
  ],

  ticketAvailability: {
    single: true,
    couple: true,
    additional: true,
  },
};

export function getActivePhase(settings, now = new Date()) {
  // Manual phase selection by admin
  if (settings.activePhaseId) {
    const selected = settings.phases.find(
      (phase) =>
        phase.id === settings.activePhaseId &&
        phase.enabled
    );

    if (selected) {
      return selected;
    }
  }

  const timestamp = now.getTime();

  const phases = settings.phases
    .filter(
      (phase) =>
        phase.enabled &&
        phase.activationMode === "scheduled" &&
        phase.startAt
    )
    .sort(
      (a, b) =>
        new Date(b.startAt).getTime() -
        new Date(a.startAt).getTime()
    );

  return (
    phases.find((phase) => {
      const starts =
        timestamp >= new Date(phase.startAt).getTime();

      const ends =
        !phase.endAt ||
        timestamp < new Date(phase.endAt).getTime();

      return starts && ends;
    }) || null
  );
}

export function calculateTicketPrice({
  settings,
  ticketType,
  additionalQuantity = 0,
  now = new Date(),
}) {
  const availability = settings.ticketAvailability;

  if (!["single", "couple"].includes(ticketType)) {
    throw new Error("Invalid ticket type");
  }

  if (!availability[ticketType]) {
    throw new Error(`${ticketType} tickets are currently unavailable`);
  }

  if (
    !Number.isInteger(additionalQuantity) ||
    additionalQuantity < 0 ||
    additionalQuantity > 20
  ) {
    throw new Error("Additional tickets must be between 0 and 20");
  }

  if (additionalQuantity > 0 && !availability.additional) {
    throw new Error("Additional tickets are currently unavailable");
  }

  const phase = getActivePhase(settings, now);

  if (!phase) {
    throw new Error("Ticket booking is currently unavailable");
  }

  const basePrice =
    ticketType === "single"
      ? phase.singlePrice
      : phase.couplePrice;

  const additional = phase.additional;

  // Correct additional ticket pricing:
  // 0 additional tickets = ₹0
  // 1 additional ticket = firstTicketPrice
  // 2 or more = bulkTicketPrice for EVERY additional ticket

  let additionalTotal = 0;
  let firstTicket = 0;
  let bulkQuantity = 0;
  let bulkUnitPrice = 0;
  let bulkTotal = 0;

  if (additionalQuantity === 1) {
    firstTicket = additional.firstTicketPrice;
    additionalTotal = firstTicket;
  } else if (additionalQuantity >= 2) {
    bulkQuantity = additionalQuantity;
    bulkUnitPrice = additional.bulkTicketPrice;
    bulkTotal = bulkQuantity * bulkUnitPrice;
    additionalTotal = bulkTotal;
  }

  return {
    phase: {
      id: phase.id,
      name: phase.name,
    },

    ticketType,
    basePrice,

    additionalQuantity,

    additionalBreakdown: {
      firstTicket,
      bulkQuantity,
      bulkUnitPrice,
      bulkTotal,
    },

    additionalTotal,
    total: basePrice + additionalTotal,
    currency: settings.currency,
  };
}
