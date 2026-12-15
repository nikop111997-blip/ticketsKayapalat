"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Check, LoaderCircle, LogOut, RefreshCw } from "lucide-react";

const EMPTY_SETTINGS = {
  eventName: "Kayapalat Academy June 2027",
  eventDate: "",
  eventTime: "",
  venue: "",
  venueAddress: "",
  bookingEnabled: true,
  bookingPausedMessage:
    "Online bookings are temporarily closed. Please contact the event team.",
};

/* ---------- Shared styles and small components ---------- */

const inputClass =
  "w-full rounded-lg border border-[#e4e3de] bg-white px-3 py-2.5 text-[14px] text-[#1b1b21] outline-none transition placeholder:text-[#a9a8b0] focus:border-[#1b1b21] focus:ring-4 focus:ring-[#1b1b21]/5";

const navigation = [
  { label: "Overview", href: "/admin/dashboard" },
  { label: "Bookings", href: "/admin/dashboard/bookings" },
  { label: "Pricing", href: "/admin/dashboard/pricing" },
  { label: "Settings", href: "/admin/dashboard/settings", active: true },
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

function Field({ label, description, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium text-[#55545e]">
        {label}
      </span>
      {children}
      {description && (
        <span className="mt-1 block text-[11px] text-[#8d8c96]">
          {description}
        </span>
      )}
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
        checked ? "bg-[#1f8a5b]" : "bg-[#d4d3cd]"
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

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState("idle"); // idle | saving | saved
  const [error, setError] = useState("");
  const savedTimer = useRef(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/settings", {
        cache: "no-store",
      });

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load settings.");
      }

      setSettings({ ...EMPTY_SETTINGS, ...result.data });
    } catch (err) {
      setError(err.message || "Unable to load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
    return () => clearTimeout(savedTimer.current);
  }, [loadSettings]);

  function updateField(field, value) {
    setSettings((current) => ({ ...current, [field]: value }));
    setError("");
  }

  async function saveSettings() {
    setSaveState("saving");
    setError("");

    try {
      const payload = {
        eventName: settings.eventName,
        eventDate: settings.eventDate,
        eventTime: settings.eventTime,
        venue: settings.venue,
        venueAddress: settings.venueAddress,
        bookingEnabled: settings.bookingEnabled,
        bookingPausedMessage: settings.bookingPausedMessage,
      };

      const response = await fetch("/api/admin/settings", {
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
        throw new Error(result.message || "Unable to save settings.");
      }

      setSettings({ ...EMPTY_SETTINGS, ...result.data });

      setSaveState("saved");
      savedTimer.current = setTimeout(() => setSaveState("idle"), 2200);
    } catch (err) {
      setError(err.message || "Unable to save settings.");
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

  return (
    <div className="min-h-screen bg-[#fafaf8] pb-28 text-[#1b1b21] font-sans">
      <Header onLogout={logout} />

      <main className="mx-auto max-w-[1120px] px-5 pt-5 sm:px-8 sm:pt-8">
        <div className="mx-auto max-w-3xl">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h1 className="text-[22px] font-semibold leading-tight tracking-tight sm:text-[28px]">
                Event settings
              </h1>
              <p className="mt-1 text-[14px] text-[#6b6a75]">
                Event details and whether customers can book.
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
            {/* Booking availability */}
            <section className="rounded-2xl border border-[#e4e3de] bg-white p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-[14px] font-semibold">
                    Accept new bookings
                  </h2>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#6b6a75]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        settings.bookingEnabled
                          ? "bg-[#1f8a5b]"
                          : "bg-[#d64545]"
                      }`}
                    />
                    {settings.bookingEnabled
                      ? "Customers can book now."
                      : "Bookings are paused."}
                  </p>
                </div>

                <Switch
                  checked={settings.bookingEnabled}
                  onChange={(value) => updateField("bookingEnabled", value)}
                  label="Accept new bookings"
                />
              </div>

              {!settings.bookingEnabled && (
                <div className="mt-4 border-t border-[#eeeeea] pt-4">
                  <Field
                    label="Message shown while paused"
                    description="Customers see this on the booking page."
                  >
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={settings.bookingPausedMessage}
                      onChange={(e) =>
                        updateField("bookingPausedMessage", e.target.value)
                      }
                      className={inputClass}
                      placeholder="Bookings are temporarily closed."
                    />
                  </Field>
                </div>
              )}
            </section>

            {/* Event information */}
            <section className="rounded-2xl border border-[#e4e3de] bg-white p-4">
              <h2 className="text-[14px] font-semibold">Event details</h2>
              <p className="mt-0.5 text-[12px] text-[#8d8c96]">
                Shown to customers during registration.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label="Event name">
                    <input
                      type="text"
                      maxLength={150}
                      value={settings.eventName}
                      onChange={(e) => updateField("eventName", e.target.value)}
                      className={inputClass}
                      placeholder="Kayapalat Academy June 2027"
                    />
                  </Field>
                </div>

                <Field label="Date">
                  <input
                    type="date"
                    value={settings.eventDate}
                    onChange={(e) => updateField("eventDate", e.target.value)}
                    className={inputClass}
                  />
                </Field>

                <Field label="Time">
                  <input
                    type="time"
                    value={settings.eventTime}
                    onChange={(e) => updateField("eventTime", e.target.value)}
                    className={inputClass}
                  />
                </Field>

                <div className="sm:col-span-2">
                  <Field label="Venue name">
                    <input
                      type="text"
                      maxLength={150}
                      value={settings.venue}
                      onChange={(e) => updateField("venue", e.target.value)}
                      className={inputClass}
                      placeholder="Where is the event?"
                    />
                  </Field>
                </div>

                <div className="sm:col-span-2">
                  <Field label="Venue address">
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={settings.venueAddress}
                      onChange={(e) =>
                        updateField("venueAddress", e.target.value)
                      }
                      className={inputClass}
                      placeholder="Full address with city and pin code"
                    />
                  </Field>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Sticky save bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e4e3de] bg-white/95 px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 sm:px-3">
          <p className="hidden text-[13px] text-[#6b6a75] sm:block">
            Changes go live as soon as you save.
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