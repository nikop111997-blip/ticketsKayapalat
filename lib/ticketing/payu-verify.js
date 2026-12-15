
import crypto from "node:crypto";
import { getPayUConfig } from "./payu";

export async function verifyPayUTransaction(txnid) {
  if (!txnid || typeof txnid !== "string") {
    throw new Error("Invalid transaction ID");
  }

  const config = getPayUConfig();

  const command = "verify_payment";

  const hash = crypto
    .createHash("sha512")
    .update(`${config.key}|${command}|${txnid}|${config.salt}`)
    .digest("hex");

  const endpoint =
    process.env.PAYU_ENV === "production"
      ? "https://info.payu.in/merchant/postservice.php?form=2"
      : "https://test.payu.in/merchant/postservice.php?form=2";

  const body = new URLSearchParams({
    key: config.key,
    command,
    var1: txnid,
    hash,
  });

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`PayU verification HTTP error: ${response.status}`);
  }

  const result = await response.json();

  if (result.status !== 1) {
    throw new Error(
      result.msg || "PayU could not verify this transaction"
    );
  }

  const transaction = result.transaction_details?.[txnid];

  if (!transaction || transaction.status === "Not Found") {
    throw new Error("Transaction not found at PayU");
  }

  return {
    txnid: transaction.txnid,
    mihpayid: transaction.mihpayid,
    status: String(transaction.status || "").toLowerCase(),
    amount: Number(transaction.amt),
    unmappedStatus: transaction.unmappedstatus || null,
    mode: transaction.mode || null,
    bankReference: transaction.bank_ref_num || null,
    raw: transaction,
  };
}
