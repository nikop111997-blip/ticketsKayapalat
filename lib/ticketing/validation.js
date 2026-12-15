
const CLUBS = [
  "Kayapalat Wellness",
  "Kayapalat 24",
  "Club 24",
  "FIT 24",
];

const MEMBER_TYPES = [
  "Active Coach",
  "Active Member",
  "Preferred Member",
];

const LEVELS = [
  "Associate",
  "Supervisor",
  "World Team",
  "Get Team",
  "Get2500",
  "Mill Team",
];

const TICKET_TYPES = ["single", "couple"];

function isValidText(value, maxLength = 100) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= maxLength
  );
}

export function validateBooking(data) {
  const errors = {};

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return {
      valid: false,
      errors: { body: "Invalid request body" },
    };
  }

  // Required personal details
  const requiredFields = {
    fullName: 100,
    mobile: 18,
     email: 254,
    city: 100,
    state: 100,
    coachName: 100,
  };

  for (const [field, maxLength] of Object.entries(requiredFields)) {
    if (!isValidText(data[field], maxLength)) {
      errors[field] = `${field} is required`;
    }
  }

  // Mobile validation
  if (typeof data.mobile === "string") {
    const mobile = data.mobile.trim();

    if (!/^\+?[0-9\s-]{10,18}$/.test(mobile)) {
      errors.mobile = "Enter a valid mobile number";
    }
  }
if (
  typeof data.email !== "string" ||
  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())
) {
  errors.email = "Please enter a valid email address";
}
  // Club validation
  if (!CLUBS.includes(data.clubName)) {
    errors.clubName = "Please select a valid club";
  }

  // Member type validation
  if (!MEMBER_TYPES.includes(data.memberType)) {
    errors.memberType = "Please select your membership type";
  }

  // Level validation
  if (!LEVELS.includes(data.level)) {
    errors.level = "Please select your level";
  }

  // Ticket type
  if (!TICKET_TYPES.includes(data.ticketType)) {
    errors.ticketType = "Select single or couple ticket";
  }

  // Spouse name required only for couple
  if (data.ticketType === "couple") {
    if (!isValidText(data.spouseName, 100)) {
      errors.spouseName =
        "Spouse name is required for couple tickets";
    }
  }

  // Additional ticket quantity
  if (
    !Number.isInteger(data.additionalQuantity) ||
    data.additionalQuantity < 0 ||
    data.additionalQuantity > 20
  ) {
    errors.additionalQuantity =
      "Additional tickets must be between 0 and 20";
  }

  // Idempotency key
  if (
    typeof data.idempotencyKey !== "string" ||
    !/^[a-f0-9-]{36}$/i.test(data.idempotencyKey)
  ) {
    errors.idempotencyKey = "Invalid booking request identifier";
  }

  // Fingerprint is optional
  if (
    data.fingerprintId !== undefined &&
    data.fingerprintId !== null &&
    (
      typeof data.fingerprintId !== "string" ||
      data.fingerprintId.length > 200 ||
      data.fingerprintId.trim().length === 0
    )
  ) {
    errors.fingerprintId = "Invalid fingerprint identifier";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export const BOOKING_OPTIONS = {
  CLUBS,
  MEMBER_TYPES,
  LEVELS,
  TICKET_TYPES,
};
