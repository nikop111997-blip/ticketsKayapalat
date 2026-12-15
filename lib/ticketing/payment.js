
import { getCollection } from "./db";

export async function initializePaymentIndexes() {
  const payments = await getCollection("payments");

  await Promise.all([
    payments.createIndex(
      { txnid: 1 },
      { unique: true, name: "payu_txnid_unique" }
    ),

    payments.createIndex(
      { bookingId: 1, createdAt: -1 },
      { name: "booking_payment_history" }
    ),

    payments.createIndex(
      { status: 1, expiresAt: 1 },
      { name: "payment_status_expiry" }
    ),

    payments.createIndex(
      { mihpayid: 1 },
      {
        sparse: true,
        name: "payu_mihpayid_index",
      }
    ),
  ]);
}
