"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  LoaderCircle,
  LogOut,
  RefreshCw,
} from "lucide-react";

function formatPrice(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

const statusStyles = {
  paid: { pill: "bg-[#e9f6ef] text-[#1f7a52]", dot: "bg-[#1f8a5b]" },
  unpaid: { pill: "bg-[#fdf4e0] text-[#8a6212]", dot: "bg-[#d99a1f]" },
  pending: { pill: "bg-[#eaf1fb] text-[#2d5f9f]", dot: "bg-[#3b7bd0]" },
  failed: { pill: "bg-[#fdeeee] text-[#a12f2f]", dot: "bg-[#d64545]" },
};

function StatusPill({ status }) {
  const style = statusStyles[status] || {
    pill: "bg-[#f1f1ee] text-[#55545e]",
    dot: "bg-[#a9a8b0]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium capitalize ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status || "Unknown"}
    </span>
  );
}

/** A group of stats in one bordered card, separated by hairlines. */
function StatGroup({ title, items }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#e4e3de] bg-white">
      <h2 className="border-b border-[#eeeeea] px-4 py-3 text-[14px] font-semibold">
        {title}
      </h2>
      <div className="grid grid-cols-2 lg:grid-cols-4">
        {items.map((item, index) => (
          <div
            key={item.label}
            className={`px-4 py-3.5 ${
              index % 2 === 1 ? "border-l border-[#eeeeea]" : ""
            } ${index >= 2 ? "border-t border-[#eeeeea] lg:border-t-0" : ""} ${
              index > 0 ? "lg:border-l" : ""
            } lg:border-[#eeeeea]`}
          >
            <p className="text-[12px] text-[#8d8c96]">{item.label}</p>
            <p className="mt-1 text-[22px] font-semibold tracking-tight tabular-nums">
              {item.value}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-[#a9a8b0]">
              {item.hint}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function AdminDashboardPage() {
  const router = useRouter();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      try {
        const response = await fetch("/api/admin/stats", { cache: "no-store" });
        const result = await response.json();

        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load dashboard");
        }

        setData(result);
      } catch (err) {
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [router]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleLogout() {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setError("Unable to log out. Please try again.");
    }
  }

  const stats = data?.stats;

  const navigation = [
    { label: "Overview", href: "/admin/dashboard", active: true },
    { label: "Bookings", href: "/admin/dashboard/bookings" },
    { label: "Pricing", href: "/admin/dashboard/pricing" },
    { label: "Settings", href: "/admin/dashboard/settings" },
  ];

  const totalPayments =
    (stats?.paidBookings ?? 0) +
    (stats?.unpaidBookings ?? 0) +
    (stats?.pendingBookings ?? 0);
  const paidShare = totalPayments
    ? Math.round(((stats?.paidBookings ?? 0) / totalPayments) * 100)
    : 0;

  const bookings = data?.recentBookings || [];

  return (
    <div className="min-h-screen bg-[#fafaf8] pb-10 text-[#1b1b21] font-sans">
      {/* Header */}
      <header className="border-b border-[#eeeeea] bg-white">
        <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-6">
            <a href="/admin/dashboard" className="flex items-baseline gap-2">
              <span className="text-[17px] font-semibold tracking-tight">
                Kayapalat Academy
              </span>
              <span className="text-[13px] text-[#8d8c96]">Admin</span>
            </a>

            <nav className="hidden items-center gap-1 md:flex">
              {navigation.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
                    item.active
                      ? "bg-[#1b1b21] text-white"
                      : "text-[#6b6a75] hover:bg-[#f4f4f1]"
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] text-[#6b6a75] transition hover:bg-[#f4f4f1]"
          >
            <LogOut size={15} />
            Log out
          </button>
        </div>

        {/* Mobile nav */}
        <nav className="flex gap-1 overflow-x-auto border-t border-[#eeeeea] px-5 py-2 md:hidden">
          {navigation.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium ${
                item.active
                  ? "bg-[#1b1b21] text-white"
                  : "text-[#6b6a75]"
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-[1120px] px-5 pt-5 sm:px-8 sm:pt-8">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-[22px] font-semibold leading-tight tracking-tight sm:text-[28px]">
              Overview
            </h1>
            <p className="mt-1 text-[14px] text-[#6b6a75]">
              Bookings and payments for June 2027.
            </p>
          </div>

          <button
            onClick={() => loadDashboard(true)}
            disabled={refreshing || loading}
            className="flex h-9 items-center gap-2 rounded-lg border border-[#e4e3de] bg-white px-3 text-[13px] font-medium text-[#3b3a44] transition hover:border-[#c9c8c2] disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#f1c9c9] bg-[#fdf3f3] px-4 py-2.5 text-[13px] text-[#a12f2f]"
          >
            {error}
            <button
              onClick={() => loadDashboard(true)}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <LoaderCircle size={26} className="animate-spin text-[#8d8c96]" />
          </div>
        ) : (
          <div className="space-y-4">
            <StatGroup
              title="Sales"
              items={[
                {
                  label: "Revenue",
                  value: formatPrice(stats?.totalRevenue),
                  hint: "Successful payments only",
                },
                {
                  label: "Bookings",
                  value: stats?.totalBookings ?? 0,
                  hint: "All registrations",
                },
                {
                  label: "Attendees",
                  value: stats?.totalAttendees ?? 0,
                  hint: "From paid bookings",
                },
                {
                  label: "Confirmed",
                  value: stats?.confirmedBookings ?? 0,
                  hint: "Confirmed registrations",
                },
              ]}
            />

            <section className="overflow-hidden rounded-2xl border border-[#e4e3de] bg-white">
              <div className="flex items-center justify-between border-b border-[#eeeeea] px-4 py-3">
                <h2 className="text-[14px] font-semibold">Payments</h2>
                <span className="text-[12px] text-[#8d8c96]">
                  {paidShare}% paid
                </span>
              </div>

              <div className="px-4 pt-3.5">
                <div className="h-1.5 overflow-hidden rounded-full bg-[#eeeeea]">
                  <div
                    className="h-full rounded-full bg-[#1f8a5b] transition-all duration-500"
                    style={{ width: `${paidShare}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: "Paid",
                    value: stats?.paidBookings ?? 0,
                    dot: "bg-[#1f8a5b]",
                  },
                  {
                    label: "Unpaid",
                    value: stats?.unpaidBookings ?? 0,
                    dot: "bg-[#d99a1f]",
                  },
                  {
                    label: "Pending",
                    value: stats?.pendingBookings ?? 0,
                    dot: "bg-[#3b7bd0]",
                  },
                  {
                    label: "Cancelled",
                    value: stats?.cancelledBookings ?? 0,
                    dot: "bg-[#d64545]",
                  },
                ].map((item) => (
                  <div key={item.label} className="px-4 py-3.5">
                    <p className="flex items-center gap-1.5 text-[12px] text-[#8d8c96]">
                      <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />
                      {item.label}
                    </p>
                    <p className="mt-1 text-[22px] font-semibold tracking-tight tabular-nums">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Recent bookings */}
            <section className="overflow-hidden rounded-2xl border border-[#e4e3de] bg-white">
              <div className="flex items-center justify-between gap-3 border-b border-[#eeeeea] px-4 py-3">
                <h2 className="text-[14px] font-semibold">Recent bookings</h2>
                <a
                  href="/admin/dashboard/bookings"
                  className="flex items-center gap-1 text-[13px] font-medium text-[#3b3a44] hover:underline"
                >
                  View all
                  <ArrowUpRight size={14} />
                </a>
              </div>

              {bookings.length === 0 ? (
                <p className="px-4 py-10 text-center text-[13px] text-[#8d8c96]">
                  No bookings yet. New registrations will show up here.
                </p>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-[#eeeeea] text-[12px] text-[#8d8c96]">
                          <th className="px-4 py-2.5 font-medium">Booking</th>
                          <th className="px-4 py-2.5 font-medium">Customer</th>
                          <th className="px-4 py-2.5 font-medium">Ticket</th>
                          <th className="px-4 py-2.5 font-medium">Amount</th>
                          <th className="px-4 py-2.5 font-medium">Payment</th>
                          <th className="px-4 py-2.5 font-medium">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f1f1ee]">
                        {bookings.map((booking) => (
                          <tr key={booking.bookingId} className="text-[13px]">
                            <td className="px-4 py-3 font-medium">
                              {booking.bookingId}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium">
                                {booking.customer?.fullName || "—"}
                              </p>
                              <p className="text-[12px] text-[#8d8c96]">
                                {booking.customer?.email || "—"}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-[#55545e]">
                              {booking.tickets?.type === "couple"
                                ? "Couple"
                                : "Single"}
                              , {booking.tickets?.totalQuantity ?? 0}{" "}
                              {(booking.tickets?.totalQuantity ?? 0) === 1
                                ? "attendee"
                                : "attendees"}
                            </td>
                            <td className="px-4 py-3 font-medium tabular-nums">
                              {formatPrice(booking.pricing?.total)}
                            </td>
                            <td className="px-4 py-3">
                              <StatusPill status={booking.paymentStatus} />
                            </td>
                            <td className="px-4 py-3 text-[12px] text-[#8d8c96]">
                              {formatDate(booking.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile list */}
                  <ul className="divide-y divide-[#f1f1ee] md:hidden">
                    {bookings.map((booking) => (
                      <li key={booking.bookingId} className="px-4 py-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-medium">
                              {booking.customer?.fullName || "—"}
                            </p>
                            <p className="truncate text-[12px] text-[#8d8c96]">
                              {booking.bookingId}
                            </p>
                          </div>
                          <p className="text-[14px] font-semibold tabular-nums">
                            {formatPrice(booking.pricing?.total)}
                          </p>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <StatusPill status={booking.paymentStatus} />
                          <span className="text-[12px] text-[#8d8c96]">
                            {booking.tickets?.type === "couple"
                              ? "Couple"
                              : "Single"}
                            , {booking.tickets?.totalQuantity ?? 0}
                            {" · "}
                            {formatDate(booking.createdAt)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            {/* Payment methods */}
            <section className="rounded-2xl border border-[#e4e3de] bg-white p-4">
              <h2 className="text-[14px] font-semibold">Payment methods</h2>
              <p className="mt-0.5 text-[12px] text-[#8d8c96]">
                Modes used in successful payments
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {data?.paymentMethods?.length ? (
                  data.paymentMethods.map((method) => (
                    <div
                      key={method.mode}
                      className="flex items-center gap-2 rounded-full border border-[#e4e3de] bg-[#f4f4f1] py-1.5 pl-3.5 pr-1.5 text-[13px]"
                    >
                      <span className="text-[#3b3a44]">{method.mode}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[12px] font-semibold tabular-nums">
                        {method.count}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-[13px] text-[#8d8c96]">
                    No successful payments yet.
                  </p>
                )}
              </div>
            </section>
          </div>
        )}

        <footer className="mt-8 border-t border-[#eeeeea] pt-5 text-center text-[12px] text-[#8d8c96]">
          Kayapalat Academy, June 2027 admin
        </footer>
      </main>
    </div>
  );
}