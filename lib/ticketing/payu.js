
import crypto from "node:crypto";

export function getPayUConfig() {
  const key = process.env.PAYU_KEY?.trim();
  const salt = process.env.PAYU_SALT?.trim();
  const env = process.env.PAYU_ENV || "test";

  if (!key || !salt) {
    throw new Error("PayU credentials are not configured");
  }

  if (!["test", "production"].includes(env)) {
    throw new Error("Invalid PAYU_ENV");
  }

  return {
    key,
    salt,
    paymentUrl:
      env === "production"
        ? "https://secure.payu.in/_payment"
        : "https://test.payu.in/_payment",
  };
}

export function sha512(value) {
  return crypto
    .createHash("sha512")
    .update(value, "utf8")
    .digest("hex");
}

export function generatePayUHash(params, salt) {
  const {
    key,
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    udf1 = "",
    udf2 = "",
    udf3 = "",
    udf4 = "",
    udf5 = "",
  } = params;

  const hashString = [
    key,
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    udf1,
    udf2,
    udf3,
    udf4,
    udf5,
    "",
    "",
    "",
    "",
    "",
    salt,
  ].join("|");

  return sha512(hashString);
}

export function verifyPayUResponse(response, salt) {
  if (!response?.hash || !response?.status) {
    return false;
  }

  const hashParts = [
    salt,
    response.status,
    "",
    "",
    "",
    "",
    "",
    response.udf5 || "",
    response.udf4 || "",
    response.udf3 || "",
    response.udf2 || "",
    response.udf1 || "",
    response.email || "",
    response.firstname || "",
    response.productinfo || "",
    response.amount || "",
    response.txnid || "",
    response.key || "",
  ];

  let hashString = hashParts.join("|");

  if (response.additionalCharges) {
    hashString =
      `${response.additionalCharges}|${hashString}`;
  }

  const calculatedHash = sha512(hashString);
  const received = String(response.hash).toLowerCase();

  if (
    !/^[a-f0-9]{128}$/.test(received) ||
    !/^[a-f0-9]{128}$/.test(calculatedHash)
  ) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(received, "hex"),
    Buffer.from(calculatedHash, "hex")
  );
}

export function formatPayUAmount(amount) {
  if (
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    throw new Error("Invalid payment amount");
  }

  return amount.toFixed(2);
}
