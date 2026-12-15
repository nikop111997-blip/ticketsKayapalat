
import { getCollection } from "./db";

export async function initializeBookingIndexes() {
  const bookings = await getCollection("bookings");

  await Promise.all([
    bookings.createIndex(
      { bookingId: 1 },
      { unique: true, name: "booking_id_unique" }
    ),

    bookings.createIndex(
      { idempotencyKey: 1 },
      {
        unique: true,
        name: "idempotency_key_unique",
        partialFilterExpression: {
          idempotencyKey: { $type: "string" },
        },
      }
    ),

    bookings.createIndex(
      { "customer.mobileNormalized": 1 },
      { name: "customer_mobile_index" }
    ),

    bookings.createIndex(
      { fingerprintId: 1 },
      {
        name: "fingerprint_index",
        sparse: true,
      }
    ),

    bookings.createIndex(
      { createdAt: -1 },
      { name: "booking_created_at_index" }
    ),

    bookings.createIndex(
      { paymentStatus: 1 },
      { name: "payment_status_index" }
    ),

    bookings.createIndex(
      { bookingStatus: 1 },
      { name: "booking_status_index" }
    ),
    bookings.createIndex(
  { "payment.txnid": 1 },
  {
    unique: true,
    sparse: true,
    name: "payment_txnid_unique",
  }
),
  ]);
}
