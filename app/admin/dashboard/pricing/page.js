"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  LoaderCircle,
  LogOut,
  RefreshCw,
} from "lucide-react";

const PHASE_LABELS = {
  super_early_bird: "Super Early Bird",
  early_bird: "Early Bird",
  regular: "Regular Price",
};

const PHASE_DESCRIPTIONS = {
  super_early_bird: "Scheduled: 17 Dec 2026 to 19 Dec 2026",
  early_bird: "Starts 19 Dec 2026. Continues until manually changed.",
  regular: "Manual activation by admin.",
};

function toLocalInputValue(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
}

function fromLocalInputValue(value) {
  if (!value) return null;
  return new Date(value).toISOString();
}

function initialForm(settings) {
  return {
    phases: (settings.phases || []).map((phase) => ({
      ...phase,
      additional: { ...phase.additional },
    })),
    ticketAvailability: {
      single: settings.ticketAvailability?.single ?? true,
      couple: settings.ticketAvailability?.couple ?? true,
      additional: settings.ticketAvailability?.additional ?? true,
    },
    activePhaseId: settings.activePhaseId ?? null,
  };
}

/* ---------- Shared styles and small components ---------- */

const inputClass =
  "h-10 w-full rounded-lg border border-[#e4e3de] bg-white px-3 text-[14px] text-[#1b1b21] outline-none transition placeholder:text-[#a9a8b0] focus:border-[#1b1b21] focus:ring-4 focus:ring-[#1b1b21]/5";

const navigation = [
  { label: "Overview", href: "/admin/dashboard" },
  { label: "Bookings", href: "/admin/dashboard/bookings" },
  { label: "Pricing", href: "/admin/dashboard/pricing", active: true },
  { label: "Settings", href: "/admin/dashboard/settings" },
];

function Header({ onLogout }) {
  return (
    <header className="border-b border-[#eeeeea] bg-white">
      <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-6">
          <Link href="/admin/dashboard" className="flex items-baseline gap-2">
            <span className="text-[17px] font-semibold tracking-tight">
              Kayapalat Academy
            </span>
            <span className="text-[13px] text-[#8d8c96]">Admin</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navigation.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
                  item.active
                    ? "bg-[#1b1b21] text-white"
                    : "text-[#6b6a75] hover:bg-[#f4f4f1]"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <button
          onClick={onLogout}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] text-[#6b6a75] transition hover:bg-[#f4f4f1]"
        >
          <LogOut size={15} />
          Log out
        </button>
      </div>

      <nav className="flex gap-1 overflow-x-auto border-t border-[#eeeeea] px-5 py-2 md:hidden">
        {navigation.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium ${
              item.active ? "bg-[#1b1b21] text-white" : "text-[#6b6a75]"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

function PriceInput({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium text-[#55545e]">
        {label}
      </span>
      <div className="flex h-10 items-center rounded-lg border border-[#e4e3de] bg-white px-3 transition focus-within:border-[#1b1b21] focus-within:ring-4 focus-within:ring-[#1b1b21]/5">
        <span className="text-[14px] text-[#8d8c96]">₹</span>
        <input
          type="number"
          min="0"
          max="1000000"
          step="1"
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="w-full bg-transparent px-2 text-[14px] font-medium tabular-nums text-[#1b1b21] outline-none"
        />
      </div>
    </label>
  );
}

function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${
        checked ? "bg-[#1b1b21]" : "bg-[#d4d3cd]"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
          checked ? "left-[18px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-[#e4e3de] bg-white px-3.5 py-3">
      <div>
        <p className="text-[14px] font-semibold">{label}</p>
        <p className="mt-0.5 text-[12px] text-[#8d8c96]">{description}</p>
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

function SelectCard({ selected, disabled, onClick, title, subtitle, note }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={selected}
      className={`flex items-start justify-between gap-2 rounded-xl border bg-white p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
        selected
          ? "border-[#1b1b21] shadow-[0_0_0_1px_#1b1b21]"
          : "border-[#e4e3de] hover:border-[#c9c8c2]"
      }`}
    >
      <div className="min-w-0">
        <p className="text-[14px] font-semibold">{title}</p>
        <p className="mt-0.5 text-[12px] leading-snug text-[#8d8c96]">
          {subtitle}
        </p>
        {note && (
          <p className="mt-1 text-[12px] font-medium text-[#a12f2f]">{note}</p>
        )}
      </div>
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
          selected
            ? "border-[#1b1b21] bg-[#1b1b21] text-white"
            : "border-[#d4d3cd]"
        }`}
      >
        {selected && <Check size={12} strokeWidth={3} />}
      </span>
    </button>
  );
}

/** idle -> saving -> saved */
function SaveButton({ state, onClick, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={state !== "idle"}
      className={`flex h-11 items-center justify-center gap-2 rounded-xl px-6 text-[15px] font-semibold text-white transition-colors duration-300 disabled:cursor-not-allowed ${
        state === "saved"
          ? "bg-[#1f8a5b]"
          : "bg-[#1b1b21] hover:bg-black disabled:opacity-60"
      } ${className}`}
    >
      {state === "saving" && (
        <>
          <LoaderCircle size={17} className="animate-spin" />
          Saving…
        </>
      )}
      {state === "saved" && (
        <>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/25">
            <Check size={13} strokeWidth={3} />
          </span>
          Saved
        </>
      )}
      {state === "idle" && "Save changes"}
    </button>
  );
}

/* ---------- Page ---------- */

export default function PricingManagementPage() {
  const [form, setForm] = useState(null);
  const [activePhase, setActivePhase] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState("idle"); // idle | saving | saved
  const [error, setError] = useState("");
  const savedTimer = useRef(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/pricing", { cache: "no-store" });

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load pricing.");
      }

      setForm(initialForm(result.data));
      setActivePhase(result.data.activePhase || null);
    } catch (err) {
      setError(err.message || "Unable to load pricing settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
    return () => clearTimeout(savedTimer.current);
  }, [loadSettings]);

  function updatePhase(phaseId, field, value) {
    setForm((current) => ({
      ...current,
      phases: current.phases.map((phase) =>
        phase.id === phaseId ? { ...phase, [field]: value } : phase
      ),
    }));
  }

  function updateAdditional(phaseId, field, value) {
    setForm((current) => ({
      ...current,
      phases: current.phases.map((phase) =>
        phase.id === phaseId
          ? { ...phase, additional: { ...phase.additional, [field]: value } }
          : phase
      ),
    }));
  }

  function updateAvailability(key, value) {
    setForm((current) => ({
      ...current,
      ticketAvailability: { ...current.ticketAvailability, [key]: value },
    }));
  }

  function activatePhase(phaseId) {
    setForm((current) => ({ ...current, activePhaseId: phaseId }));
    setError("");
  }

  async function saveSettings() {
    if (!form) return;

    setSaveState("saving");
    setError("");

    try {
      const payload = {
        ...form,
        phases: form.phases.map((phase) => ({
          ...phase,
          startAt: phase.startAt ? new Date(phase.startAt).toISOString() : null,
          endAt: phase.endAt ? new Date(phase.endAt).toISOString() : null,
        })),
      };

      const response = await fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save pricing.");
      }

      setForm(initialForm(result.data));
      setActivePhase(result.data.activePhase || null);

      setSaveState("saved");
      savedTimer.current = setTimeout(() => setSaveState("idle"), 2200);
    } catch (err) {
      setError(err.message || "Unable to save pricing settings.");
      setSaveState("idle");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/admin/login";
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafaf8]">
        <LoaderCircle size={26} className="animate-spin text-[#8d8c96]" />
      </div>
    );
  }

  if (!form) {
    return (
      <div className="min-h-screen bg-[#fafaf8] p-6 text-[#1b1b21]">
        <div
          role="alert"
          className="mx-auto mt-10 max-w-md rounded-2xl border border-[#f1c9c9] bg-[#fdf3f3] p-5 text-[14px] text-[#a12f2f]"
        >
          <p>{error || "Unable to load settings."}</p>
          <button
            onClick={loadSettings}
            className="mt-3 h-9 rounded-lg bg-[#1b1b21] px-4 text-[13px] font-medium text-white"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafaf8] pb-28 text-[#1b1b21] font-sans">
      <Header onLogout={logout} />

      <main className="mx-auto max-w-[1120px] px-5 pt-5 sm:px-8 sm:pt-8">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-[22px] font-semibold leading-tight tracking-tight sm:text-[28px]">
              Pricing
            </h1>
            <p className="mt-1 text-[14px] text-[#6b6a75]">
              Set ticket prices, phases and what customers can buy.
            </p>
          </div>

          <button
            onClick={loadSettings}
            disabled={saveState === "saving"}
            className="flex h-9 items-center gap-2 rounded-lg border border-[#e4e3de] bg-white px-3 text-[13px] font-medium text-[#3b3a44] transition hover:border-[#c9c8c2] disabled:opacity-50"
          >
            <RefreshCw size={14} />
            Reload
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-xl border border-[#f1c9c9] bg-[#fdf3f3] px-4 py-2.5 text-[13px] text-[#a12f2f]"
          >
            <AlertCircle size={16} className="shrink-0" />
            {error}
          </div>
        )}

        <div className="space-y-4">
          {/* Active phase */}
          <section className="rounded-2xl border border-[#e4e3de] bg-white p-4">
            <h2 className="text-[14px] font-semibold">Active phase</h2>
            <p className="mt-0.5 text-[12px] text-[#8d8c96]">
              Choose which phase new bookings use, or let the schedule decide.
            </p>

            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {form.phases.map((phase) => (
                <SelectCard
                  key={phase.id}
                  selected={form.activePhaseId === phase.id}
                  disabled={!phase.enabled}
                  onClick={() => activatePhase(phase.id)}
                  title={PHASE_LABELS[phase.id] || phase.name}
                  subtitle={PHASE_DESCRIPTIONS[phase.id]}
                  note={!phase.enabled ? "Disabled" : null}
                />
              ))}

              <SelectCard
                selected={form.activePhaseId === null}
                onClick={() => activatePhase(null)}
                title="Automatic schedule"
                subtitle="Use each phase's start and end dates."
              />
            </div>

            <p className="mt-3 rounded-lg bg-[#f4f4f1] px-3 py-2 text-[12px] text-[#55545e]">
              Right now the schedule resolves to{" "}
              <span className="font-semibold text-[#1b1b21]">
                {activePhase?.name || "no active phase"}
              </span>
              . Picking a phase above overrides it until you choose Automatic
              schedule again.
            </p>
          </section>

          {/* Phase pricing */}
          <div className="pt-2">
            <h2 className="text-[15px] font-semibold">Phase pricing</h2>
            <p className="mt-0.5 text-[12px] text-[#8d8c96]">
              Prices are in rupees. Extra ticket pricing depends only on how
              many extra tickets are added.
            </p>
          </div>

          {form.phases.map((phase) => (
            <section
              key={phase.id}
              className="overflow-hidden rounded-2xl border border-[#e4e3de] bg-white"
            >
              <div className="flex items-center justify-between gap-4 border-b border-[#eeeeea] px-4 py-3">
                <div>
                  <h3 className="text-[14px] font-semibold">
                    {PHASE_LABELS[phase.id] || phase.name}
                  </h3>
                  <p className="mt-0.5 text-[12px] text-[#8d8c96]">
                    {PHASE_DESCRIPTIONS[phase.id]}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="hidden text-[12px] text-[#6b6a75] sm:inline">
                    {phase.enabled ? "Enabled" : "Disabled"}
                  </span>
                  <Switch
                    checked={phase.enabled}
                    onChange={(value) => updatePhase(phase.id, "enabled", value)}
                    label={`${PHASE_LABELS[phase.id] || phase.name} enabled`}
                  />
                </div>
              </div>

              <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                <PriceInput
                  label="Single ticket"
                  value={phase.singlePrice}
                  onChange={(value) => updatePhase(phase.id, "singlePrice", value)}
                />
                <PriceInput
                  label="Couple ticket"
                  value={phase.couplePrice}
                  onChange={(value) => updatePhase(phase.id, "couplePrice", value)}
                />
                <PriceInput
                  label="Extra ticket #1"
                  value={phase.additional.firstTicketPrice}
                  onChange={(value) =>
                    updateAdditional(phase.id, "firstTicketPrice", value)
                  }
                />
                <PriceInput
                  label={`Extra ticket #${phase.additional.bulkStartsAt} onwards`}
                  value={phase.additional.bulkTicketPrice}
                  onChange={(value) =>
                    updateAdditional(phase.id, "bulkTicketPrice", value)
                  }
                />

                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium text-[#55545e]">
                    Bulk price starts at extra ticket
                  </span>
                  <input
                    type="number"
                    min="2"
                    max="20"
                    value={phase.additional.bulkStartsAt}
                    onChange={(event) =>
                      updateAdditional(
                        phase.id,
                        "bulkStartsAt",
                        Number(event.target.value)
                      )
                    }
                    className={inputClass}
                  />
                </label>
              </div>

              <div className="grid gap-3 border-t border-[#eeeeea] bg-[#fafaf8] p-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium text-[#55545e]">
                    Starts at
                  </span>
                  <input
                    type="datetime-local"
                    value={toLocalInputValue(phase.startAt)}
                    onChange={(event) =>
                      updatePhase(
                        phase.id,
                        "startAt",
                        fromLocalInputValue(event.target.value)
                      )
                    }
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium text-[#55545e]">
                    Ends at
                  </span>
                  <input
                    type="datetime-local"
                    value={toLocalInputValue(phase.endAt)}
                    onChange={(event) =>
                      updatePhase(
                        phase.id,
                        "endAt",
                        fromLocalInputValue(event.target.value)
                      )
                    }
                    className={inputClass}
                  />
                  <span className="mt-1 block text-[11px] text-[#8d8c96]">
                    Leave empty for no end date.
                  </span>
                </label>
              </div>
            </section>
          ))}

          {/* Availability */}
          <section className="rounded-2xl border border-[#e4e3de] bg-white p-4">
            <h2 className="text-[14px] font-semibold">Ticket availability</h2>
            <p className="mt-0.5 text-[12px] text-[#8d8c96]">
              Turn off an option to stop customers from choosing it.
            </p>

            <div className="mt-3 grid gap-3 md:grid-cols-3">
              <ToggleRow
                label="Single ticket"
                description="Allow single bookings."
                checked={form.ticketAvailability.single}
                onChange={(value) => updateAvailability("single", value)}
              />
              <ToggleRow
                label="Couple ticket"
                description="Allow couple bookings."
                checked={form.ticketAvailability.couple}
                onChange={(value) => updateAvailability("couple", value)}
              />
              <ToggleRow
                label="Extra tickets"
                description="Allow extra tickets with a booking."
                checked={form.ticketAvailability.additional}
                onChange={(value) => updateAvailability("additional", value)}
              />
            </div>
          </section>
        </div>
      </main>

      {/* Sticky save bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e4e3de] bg-white/95 px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 sm:px-3">
          <p className="hidden text-[13px] text-[#6b6a75] sm:block">
            Changes apply to new bookings as soon as you save.
          </p>
          <SaveButton
            state={saveState}
            onClick={saveSettings}
            className="w-full sm:w-auto sm:min-w-[160px]"
          />
        </div>
      </div>
    </div>
  );
}