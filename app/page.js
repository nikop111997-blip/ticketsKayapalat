"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import {
  Check,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  Lock,
  Minus,
  Plus,
  X,
} from "lucide-react";
import Image from "next/image";

const CLUBS = ["Kayapalat Wellness", "Kayapalat 24", "Club 24", "FIT 24"];

const initialForm = {
  fullName: "",
  email: "",
  spouseName: "",
  mobile: "",
   clubName: "",
  ticketType: "single",
  additionalQuantity: 0,
};

function formatPrice(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

/* ---------- Shared styles ---------- */

const inputClass =
  "w-full rounded-lg border border-[#e4e3de] bg-white px-3 py-2.5 text-[14px] text-[#1b1b21] outline-none transition placeholder:text-[#a9a8b0] focus:border-[#1b1b21] focus:ring-4 focus:ring-[#1b1b21]/5";

/* ---------- Small building blocks (defined outside Home so inputs keep focus) ---------- */

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium text-[#55545e]">
        {label}
      </span>
      {children}
    </label>
  );
}
function SelectField({ label, value, onChange, options }) {
  return (
    <Field label={label}>
      <div className="relative">
        <select
          className={`${inputClass} appearance-none pr-9 ${
            value ? "" : "text-[#a9a8b0]"
          }`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
        >
          <option value="">Select {label.toLowerCase()}</option>
          {options.map((option) => (
            <option key={option} value={option} className="text-[#1b1b21]">
              {option}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8d8c96]"
        />
      </div>
    </Field>
  );
}

function Stepper({ value, onMinus, onPlus, disableMinus, disablePlus }) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-[#e4e3de] bg-white p-1">
      <button
        type="button"
        onClick={onMinus}
        disabled={disableMinus}
        aria-label="Remove one ticket"
        className="flex h-8 w-8 items-center justify-center rounded-md text-[#3b3a44] transition hover:bg-[#f4f4f1] disabled:opacity-30"
      >
        <Minus size={15} />
      </button>
      <span className="w-7 text-center text-[15px] font-semibold tabular-nums">
        {value}
      </span>
      <button
        type="button"
        onClick={onPlus}
        disabled={disablePlus}
        aria-label="Add one ticket"
        className="flex h-8 w-8 items-center justify-center rounded-md text-[#3b3a44] transition hover:bg-[#f4f4f1] disabled:opacity-30"
      >
        <Plus size={15} />
      </button>
    </div>
  );
}

/** idle -> loading -> success */
function PayButton({ status, disabled, total, className = "" }) {
  const isLoading = status === "loading";
  const isSuccess = status === "success";

  return (
    <button
      type="submit"
      form="bookingForm"
      disabled={disabled || isLoading || isSuccess}
      className={`relative flex h-11 items-center justify-center gap-2 overflow-hidden rounded-xl px-6 text-[15px] font-semibold text-white transition-colors duration-300 disabled:cursor-not-allowed ${
        isSuccess
          ? "bg-[#1f8a5b]"
          : "bg-[#1b1b21] hover:bg-black disabled:opacity-60"
      } ${className}`}
    >
      {isLoading && (
        <>
          <LoaderCircle size={18} className="animate-spin" />
          Securing your seats…
        </>
      )}
      {isSuccess && (
        <>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/25">
            <Check size={13} strokeWidth={3} />
          </span>
          Booked. Opening PayU…
        </>
      )}
      {status === "idle" && <>Pay {formatPrice(total)}</>}
    </button>
  );
}

function SummaryLines({ form, breakdown, phaseName }) {
  if (!breakdown) return null;

  const Row = ({ left, sub, right, bold }) => (
    <div className="flex items-start justify-between gap-4 py-1.5 text-[13px]">
      <div>
        <p className={bold ? "font-semibold text-[#1b1b21]" : "text-[#55545e]"}>
          {left}
        </p>
        {sub && <p className="mt-0.5 text-[12px] text-[#8d8c96]">{sub}</p>}
      </div>
      <span className="font-medium tabular-nums text-[#1b1b21]">{right}</span>
    </div>
  );

  return (
    <div className="divide-y divide-[#eeeeea]">
      <Row
        bold
        left={form.ticketType === "couple" ? "Couple ticket" : "Single ticket"}
        sub={form.ticketType === "couple" ? "2 attendees" : "1 attendee"}
        right={formatPrice(breakdown.basePrice)}
      />

            {form.additionalQuantity === 1 && (
        <Row
          left="1 additional ticket"
          right={formatPrice(breakdown.firstTicket)}
        />
      )}

      {breakdown.bulkQuantity > 0 && (
        <Row
          left={`${breakdown.bulkQuantity} more at ${formatPrice(
            breakdown.bulkUnitPrice
          )}`}
          right={formatPrice(breakdown.bulkTotal)}
        />
      )}

      <Row left="Total attendees" right={breakdown.totalQuantity} />

      {phaseName && <Row left="Pricing phase" right={phaseName} />}

      <div className="flex items-baseline justify-between pt-3">
        <span className="text-[14px] font-semibold">Total</span>
        <span className="text-[24px] font-semibold tracking-tight tabular-nums">
          {formatPrice(breakdown.total)}
        </span>
      </div>
    </div>
  );
}
function PassPreview({ form }) {
  const initials =
    form.fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "K";

  const Detail = ({ label, value }) => (
    <div className="flex justify-between gap-4 py-1.5 text-[13px]">
      <span className="text-[#8d8c96]">{label}</span>
      <span
        className={`text-right ${
          value ? "font-medium text-[#1b1b21]" : "text-[#c2c1c8]"
        }`}
      >
        {value || "—"}
      </span>
    </div>
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-[#e4e3de] bg-white">
      <div className="h-16 bg-[linear-gradient(160deg,#003460_10%,#003460_35%,#ffce00_100%)]" />

      <div className="px-4 pb-4">
        <div className="-mt-6 flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-[#1b1b21] text-[17px] font-semibold text-white">
          {initials}
        </div>

        <h2 className="mt-3 text-[19px] font-semibold tracking-tight">
          {form.fullName || "Your name"}
        </h2>

        <p className="text-[13px] text-[#8d8c96]">
          Kayapalat Academy, June 2027
        </p>

        <div className="mt-3 divide-y divide-[#eeeeea] border-t border-[#eeeeea]">
          <Detail
            label="Ticket"
            value={form.ticketType === "couple" ? "Couple" : "Single"}
          />

          {form.ticketType === "couple" && (
            <Detail label="Spouse" value={form.spouseName} />
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Page ---------- */

export default function Home() {
  const [form, setForm] = useState(initialForm);
  const [pricing, setPricing] = useState(null);
  const [fingerprintId, setFingerprintId] = useState("");
  const [loadingPricing, setLoadingPricing] = useState(true);
  const [status, setStatus] = useState("idle"); // idle | loading | success
  const [error, setError] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [existingPaidBooking, setExistingPaidBooking] = useState(null);
const [duplicateModalOpen, setDuplicateModalOpen] = useState(false);
const [showExistingDetails, setShowExistingDetails] = useState(false);
const [checkingFingerprint, setCheckingFingerprint] = useState(true);

 useEffect(() => {
  async function initialize() {
    try {
      const [pricingResponse, fingerprintAgent] = await Promise.all([
        fetch("/api/pricing", { cache: "no-store" }),
        FingerprintJS.load(),
      ]);

      const pricingData = await pricingResponse.json();

      if (!pricingResponse.ok || !pricingData.success) {
        throw new Error("Unable to load ticket pricing.");
      }

      setPricing(pricingData);

      const visitor = await fingerprintAgent.get();
      const visitorId = visitor.visitorId;

      setFingerprintId(visitorId);

      // Check whether this fingerprint has already paid.
      try {
        const checkResponse = await fetch(
          "/api/bookings/check-fingerprint",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            cache: "no-store",
            body: JSON.stringify({
              fingerprintId: visitorId,
            }),
          }
        );

        const checkData = await checkResponse.json();

        if (checkResponse.ok && checkData.success) {
          if (checkData.hasPaidBooking) {
            setExistingPaidBooking(checkData.booking);
            setDuplicateModalOpen(true);
          }
        }
      } catch (checkError) {
        console.error("Previous booking check failed:", checkError);
      }
    } catch (err) {
      setError(err.message || "Unable to initialize booking.");
    } finally {
      setLoadingPricing(false);
      setCheckingFingerprint(false);
    }
  }

  initialize();
}, []);

  const activePricing = pricing?.pricing;

   const breakdown = useMemo(() => {
    if (!activePricing) return null;

    const basePrice =
      form.ticketType === "couple"
        ? activePricing.couple
        : activePricing.single;

    const quantity = Number(form.additionalQuantity);

    // Exactly 1 extra ticket: use firstTicketPrice.
    const firstTicket =
      quantity === 1
        ? activePricing.additional.firstTicketPrice
        : 0;

    // 2 or more extra tickets: bulk price applies to ALL extra tickets.
    const bulkQuantity = quantity >= 2 ? quantity : 0;
    const bulkUnitPrice = activePricing.additional.bulkTicketPrice;
    const bulkTotal = bulkQuantity * bulkUnitPrice;

    const additionalTotal = firstTicket + bulkTotal;

    return {
      basePrice,
      firstTicket,
      bulkQuantity,
      bulkUnitPrice,
      bulkTotal,
      additionalTotal,
      total: basePrice + additionalTotal,
      totalQuantity:
        (form.ticketType === "couple" ? 2 : 1) + quantity,
    };
  }, [activePricing, form.ticketType, form.additionalQuantity]);

  const updateField = useCallback((field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setError("");
  }, []);

  const changeAdditional = (amount) => {
    setForm((previous) => ({
      ...previous,
      additionalQuantity: Math.min(
        20,
        Math.max(0, previous.additionalQuantity + amount)
      ),
    }));
  };

  const canBook =
    !loadingPricing &&
    pricing?.bookingAvailable &&
    pricing?.ticketAvailability?.[form.ticketType] &&
    !(form.additionalQuantity > 0 && !pricing?.ticketAvailability?.additional);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!pricing?.bookingAvailable || !breakdown) {
      setError("Ticket booking is currently unavailable.");
      return;
    }

    if (!canBook) {
      setError("The selected ticket type is currently unavailable.");
      return;
    }

    setSheetOpen(false);
    setStatus("loading");

    try {
      const bookingPayload = {
        ...form,
        additionalQuantity: Number(form.additionalQuantity),
        idempotencyKey: crypto.randomUUID(),
        fingerprintId: fingerprintId || undefined,
      };

      const bookingResponse = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookingPayload),
      });
      const bookingData = await bookingResponse.json();

      if (!bookingResponse.ok || !bookingData.success) {
        throw new Error(bookingData.message || "Unable to create booking.");
      }

      const bookingId = bookingData.data?.bookingId;
      if (!bookingId) throw new Error("Booking ID was not returned.");

      const paymentResponse = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });
      const paymentData = await paymentResponse.json();

      if (
        !paymentResponse.ok ||
        !paymentData.success ||
        !paymentData.paymentUrl ||
        !paymentData.params
      ) {
        throw new Error(paymentData.message || "Unable to initiate payment.");
      }

      // Show the success state for a moment, then hand off to PayU.
      setStatus("success");
      await new Promise((resolve) => setTimeout(resolve, 1100));

      const payuForm = document.createElement("form");
      payuForm.method = "POST";
      payuForm.action = paymentData.paymentUrl;

      Object.entries(paymentData.params).forEach(([name, value]) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = String(value ?? "");
        payuForm.appendChild(input);
      });

      document.body.appendChild(payuForm);
      payuForm.submit();
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
      setStatus("idle");
    }
  }

  const tickets = [
    {
      id: "single",
      title: "Single",
      subtitle: "One person",
      price: activePricing?.single,
    },
    {
      id: "couple",
      title: "Couple",
      subtitle: "Two people",
      price: activePricing?.couple,
    },
  ];

  const bookingUnavailable = !loadingPricing && !pricing?.bookingAvailable;
  const busy = status !== "idle";

  return (
    <main className="min-h-screen bg-[#fafaf8] pb-28 text-[#1b1b21] lg:pb-10 font-sans">
      {/* Header */}
      <header className="border-b border-[#eeeeea] bg-white">
        <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between px-5 sm:px-8">
          <a href="/" className="text-[17px] font-semibold tracking-tight flex items-center">
           <Image src='/lo.png' height={20} width={40} alt="logo" /> Kayapalat Coach Academy
          </a>
          <span className="hidden sm:flex items-center gap-1.5 text-[13px] text-[#8d8c96]">
            <Lock size={13} />
            Secure checkout
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-[1120px] px-5 pt-5 sm:px-8 sm:pt-8">
        <div className="mb-5 max-w-xl sm:mb-6">
          <h1 className="text-[22px] font-semibold leading-tight tracking-tight sm:text-[28px]">
            Reserve your seat
          </h1>
          <p className="mt-1 text-[14px] leading-relaxed text-[#6b6a75]">
          Choose a ticket, fill your details and pay securely. Your booking is confirmed once payment goes through
          </p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
          {/* Form */}
          <form
            id="bookingForm"
            onSubmit={handleSubmit}
            className="min-w-0"
          >
            <fieldset disabled={busy} className="min-w-0 space-y-6">
              <section>
                <h2 className="mb-3 text-[15px] font-semibold">Choose ticket</h2>

                <div className="grid grid-cols-2 gap-3">
                  {tickets.map((ticket) => {
                    const selected = form.ticketType === ticket.id;
                    const available = pricing?.ticketAvailability?.[ticket.id];

                    return (
                      <button
                        key={ticket.id}
                        type="button"
                        disabled={!available}
                        onClick={() => updateField("ticketType", ticket.id)}
                        aria-pressed={selected}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          selected
                            ? "border-[#1b1b21] bg-white shadow-[0_0_0_1px_#1b1b21]"
                            : "border-[#e4e3de] bg-white hover:border-[#c9c8c2]"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold">
                            {ticket.title}
                          </p>
                          <p className="text-[11px] text-[#8d8c96]">
                            {available || loadingPricing
                              ? ticket.subtitle
                              : "Unavailable"}
                          </p>
                          <p className="mt-1 text-[16px] font-semibold tabular-nums">
                            {ticket.price != null
                              ? formatPrice(ticket.price)
                              : "—"}
                          </p>
                        </div>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? "border-[#1b1b21] bg-[#1b1b21] text-white"
                              : "border-[#d4d3cd]"
                          }`}
                        >
                          {selected && <Check size={12} strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  })}
                </div>

               
              </section>

             <section className="border-t border-[#eeeeea] pt-5">
  <h2 className="mb-3 text-[15px] font-semibold">Your details</h2>

  <div className="grid gap-3 sm:grid-cols-2">
    <Field label="Full name">
      <input
        className={inputClass}
        placeholder="As you want it on your pass"
        value={form.fullName}
        onChange={(e) => updateField("fullName", e.target.value)}
        maxLength={100}
        autoComplete="name"
        required
      />
    </Field>

    {form.ticketType === "couple" && (
      <Field label="Spouse name">
        <input
          className={inputClass}
          placeholder="Full name of your spouse"
          value={form.spouseName}
          onChange={(e) =>
            updateField("spouseName", e.target.value)
          }
          maxLength={100}
          required
        />
      </Field>
    )}

    <Field label="Email">
      <input
        className={inputClass}
        type="email"
        placeholder="you@example.com"
        value={form.email}
        onChange={(e) => updateField("email", e.target.value)}
        maxLength={254}
        autoComplete="email"
        required
      />
    </Field>

    <Field label="Mobile number">
      <input
        className={inputClass}
        type="tel"
        inputMode="tel"
        placeholder="+91 98765 43210"
        value={form.mobile}
        onChange={(e) => updateField("mobile", e.target.value)}
        maxLength={18}
        autoComplete="tel"
        required
      />
    </Field>
    <SelectField
  label="Club"
  value={form.clubName}
  onChange={(value) => updateField("clubName", value)}
  options={[
    "Kayapalat Wellness",
    "Kayapalat 24",
    "Club 24",
    "FIT 24",
  ]}
/>
  </div>
</section>
               <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#e4e3de] bg-white px-3 py-2.5">
                  <div>
                    <p className="text-[14px] font-semibold">Extra tickets</p>
                    <p className="text-[11px] text-[#8d8c96]">
                      For friends or team, up to 20
                    </p>
                  </div>
                  <Stepper
                    value={form.additionalQuantity}
                    onMinus={() => changeAdditional(-1)}
                    onPlus={() => changeAdditional(1)}
                    disableMinus={form.additionalQuantity <= 0}
                    disablePlus={
                      form.additionalQuantity >= 20 ||
                      !pricing?.ticketAvailability?.additional
                    }
                  />
                </div>
            </fieldset>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-[#f1c9c9] bg-[#fdf3f3] px-4 py-2.5 text-[13px] text-[#a12f2f]"
              >
                {error}
              </div>
            )}

            {bookingUnavailable && (
              <div className="mt-4 rounded-xl border border-[#efdfb8] bg-[#fdf8ea] px-4 py-2.5 text-[13px] text-[#7a5b10]">
                Booking is closed right now. Please check back soon.
              </div>
            )}
          </form>

          {/* Desktop sidebar */}
          <aside className="hidden space-y-3 lg:sticky lg:top-6 lg:block">
            <PassPreview form={form} />

            <div className="rounded-2xl border border-[#e4e3de] bg-white p-4">
              <h3 className="mb-1 text-[15px] font-semibold">Order summary</h3>

              {loadingPricing ? (
                <div className="flex items-center gap-2 py-6 text-[13px] text-[#8d8c96]">
                  <LoaderCircle size={16} className="animate-spin" />
                  Loading prices…
                </div>
              ) : (
                <SummaryLines
                  form={form}
                  breakdown={breakdown}
                  phaseName={pricing?.phase?.name}
                />
              )}

              <PayButton
                status={status}
                disabled={!canBook || !breakdown}
                total={breakdown?.total}
                className="mt-4 w-full"
              />

              <p className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-[#8d8c96]">
                <Lock size={12} />
                Payments are processed by PayU
              </p>
            </div>
          </aside>
        </div>

        <footer className="mt-8 border-t border-[#eeeeea] pt-6 text-center text-[12px] text-[#8d8c96]">
          © 2027 Kayapalat Academy. All rights reserved.
        </footer>
      </div>

      {/* Mobile: details sheet */}
      <div
        className={`fixed inset-0 z-40 lg:hidden ${
          sheetOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!sheetOpen}
      >
        <div
          onClick={() => setSheetOpen(false)}
          className={`absolute inset-0 bg-black/35 transition-opacity duration-300 ${
            sheetOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <div
          className={`absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-3xl bg-white px-5 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-3 transition-transform duration-300 ease-out ${
            sheetOpen ? "translate-y-0" : "translate-y-full"
          }`}
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#dddcd6]" />
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[17px] font-semibold">Order details</h3>
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              aria-label="Close details"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f4f1]"
            >
              <X size={16} />
            </button>
          </div>

          <SummaryLines
            form={form}
            breakdown={breakdown}
            phaseName={pricing?.phase?.name}
          />
        </div>
      </div>

{/* Previous paid booking modal */}
{duplicateModalOpen && existingPaidBooking && (
  <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="previous-booking-title"
      className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
    >
      <div className="bg-[#1b1b21] px-6 py-6 text-center text-white">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/15">
          <Check size={28} />
        </div>

        <h2
          id="previous-booking-title"
          className="text-xl font-semibold"
        >
          You have already booked!
        </h2>

        <p className="mt-2 text-sm text-white/70">
          We found a previously paid booking associated with this device.
        </p>
      </div>

      <div className="p-5">
        <div className="rounded-xl border border-[#e4e3de] bg-[#fafaf8] p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-[#8d8c96]">
              Previous booking
            </span>

            <span className="rounded-full bg-[#e4f5eb] px-2.5 py-1 text-xs font-semibold text-[#21804d]">
              Paid
            </span>
          </div>

          <p className="mt-1 text-lg font-bold">
            {existingPaidBooking.bookingId}
          </p>

          <div className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-[#8d8c96]">Ticket type</span>
              <span className="font-medium capitalize">
                {existingPaidBooking.ticketType}
              </span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-[#8d8c96]">Total attendees</span>
              <span className="font-medium">
                {existingPaidBooking.totalQuantity}
              </span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-[#8d8c96]">Amount paid</span>
              <span className="font-semibold">
                {formatPrice(existingPaidBooking.amount)}
              </span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-[#8d8c96]">Booking date</span>
              <span className="text-right font-medium">
                {existingPaidBooking.bookingDate
                  ? new Date(
                      existingPaidBooking.bookingDate
                    ).toLocaleDateString("en-IN")
                  : "—"}
              </span>
            </div>
          </div>

          {showExistingDetails && (
            <div className="mt-3 border-t border-[#e4e3de] pt-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-[#8d8c96]">Pricing phase</span>
                <span className="font-medium">
                  {existingPaidBooking.phase || "—"}
                </span>
              </div>

              <div className="flex justify-between gap-3 mt-2">
                <span className="text-[#8d8c96]">Booking status</span>
                <span className="font-medium capitalize">
                  {existingPaidBooking.bookingStatus || "—"}
                </span>
              </div>

              <div className="flex justify-between gap-3 mt-2">
                <span className="text-[#8d8c96]">Additional tickets</span>
                <span className="font-medium">
                  {existingPaidBooking.additionalQuantity ?? 0}
                </span>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            setShowExistingDetails((previous) => !previous)
          }
          className="mt-4 w-full text-center text-sm font-semibold text-[#55545e] underline underline-offset-4"
        >
          {showExistingDetails
            ? "Hide booking details"
            : "View booking details"}
        </button>

        <button
          type="button"
          onClick={() => {
            setDuplicateModalOpen(false);
            setShowExistingDetails(false);
          }}
          className="mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-[#1b1b21] text-sm font-semibold text-white transition hover:bg-black"
        >
          Book More
        </button>

        <p className="mt-3 text-center text-xs text-[#8d8c96]">
          You can continue and book additional tickets.
        </p>
      </div>
    </div>
  </div>
)}

      {/* Mobile: sticky payment footer */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#e4e3de] bg-white/95 px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setSheetOpen((open) => !open)}
            className="flex flex-col items-start text-left"
            aria-expanded={sheetOpen}
          >
            <span className="text-[12px] text-[#8d8c96]">
              {breakdown ? `${breakdown.totalQuantity} attendee(s)` : "Total"}
            </span>
            <span className="flex items-center gap-1 text-[20px] font-semibold tabular-nums">
              {loadingPricing ? "…" : formatPrice(breakdown?.total)}
              <ChevronUp
                size={16}
                className={`text-[#8d8c96] transition-transform ${
                  sheetOpen ? "rotate-180" : ""
                }`}
              />
            </span>
          </button>

          <PayButton
            status={status}
            disabled={!canBook || !breakdown}
            total={breakdown?.total}
            className="flex-1"
          />
        </div>
      </div>
    </main>
  );
}