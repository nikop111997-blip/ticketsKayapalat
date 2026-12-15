"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  LoaderCircle,
  LogOut,
  RefreshCw,
  Search,
  Ticket,
  X,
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

const paymentStyles = {
  paid: { pill: "bg-[#e9f6ef] text-[#1f7a52]", dot: "bg-[#1f8a5b]" },
  unpaid: { pill: "bg-[#fdf4e0] text-[#8a6212]", dot: "bg-[#d99a1f]" },
  pending: { pill: "bg-[#eaf1fb] text-[#2d5f9f]", dot: "bg-[#3b7bd0]" },
  failed: { pill: "bg-[#fdeeee] text-[#a12f2f]", dot: "bg-[#d64545]" },
};

const bookingStyles = {
  confirmed: { pill: "bg-[#e9f6ef] text-[#1f7a52]", dot: "bg-[#1f8a5b]" },
  pending: { pill: "bg-[#fdf4e0] text-[#8a6212]", dot: "bg-[#d99a1f]" },
  cancelled: { pill: "bg-[#fdeeee] text-[#a12f2f]", dot: "bg-[#d64545]" },
};

function Status({ value, styles }) {
  const style = styles[value] || {
    pill: "bg-[#f1f1ee] text-[#55545e]",
    dot: "bg-[#a9a8b0]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium capitalize ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {value || "Unknown"}
    </span>
  );
}

const fieldClass =
  "h-10 w-full rounded-lg border border-[#e4e3de] bg-white px-3 text-[14px] text-[#1b1b21] outline-none transition placeholder:text-[#a9a8b0] focus:border-[#1b1b21] focus:ring-4 focus:ring-[#1b1b21]/5";

function FilterSelect({ value, onChange, children }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${fieldClass} appearance-none pr-9 ${
          value ? "" : "text-[#6b6a75]"
        }`}
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8d8c96]"
      />
    </div>
  );
}

function DetailGrid({ title, items, breakAll }) {
  return (
    <div>
      <h3 className="mb-3 text-[14px] font-semibold">{title}</h3>
      <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
        {items.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[12px] text-[#8d8c96]">{label}</dt>
            <dd
              className={`mt-0.5 text-[14px] font-medium ${
                breakAll ? "break-all" : "break-words"
              }`}
            >
              {value || "—"}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function AdminBookingsPage() {
  const router = useRouter();

  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [bookingStatus, setBookingStatus] = useState("");
  const [selected, setSelected] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadBookings = useCallback(
    async (page = 1, refresh = false) => {
      if (refresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "20",
        });

        if (search) params.set("search", search);
        if (paymentStatus) params.set("paymentStatus", paymentStatus);
        if (bookingStatus) params.set("bookingStatus", bookingStatus);

        const response = await fetch(
          `/api/admin/bookings?${params.toString()}`,
          { cache: "no-store" }
        );
        const result = await response.json();

        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load bookings");
        }

        setBookings(result.data || []);
        setPagination(result.pagination);
      } catch (err) {
        setError(err.message || "Unable to load bookings");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, paymentStatus, bookingStatus, router]
  );

  useEffect(() => {
    loadBookings(1);
  }, [loadBookings]);

  // Close the detail view with Escape.
  useEffect(() => {
    if (!selected) return;
    const onKey = (e) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  function handleSearch(event) {
    event.preventDefault();
    setSearch(searchInput.trim());
  }

  function exportCSV() {
    if (!bookings.length) return;

    const columns = [
      "Booking ID",
      "Name",
      "Email",
      "Mobile",
      "City",
      "State",
      "Club",
      "Coach",
      "Member Type",
      "Level",
      "Ticket Type",
      "Base Quantity",
      "Additional Quantity",
      "Total Quantity",
      "Amount",
      "Payment Status",
      "Booking Status",
      "Payment Mode",
      "Transaction ID",
      "Created At",
    ];

    const rows = bookings.map((booking) => [
      booking.bookingId,
      booking.customer?.fullName,
      booking.customer?.email,
      booking.customer?.mobile,
      booking.customer?.city,
      booking.customer?.state,
      booking.customer?.clubName,
      booking.customer?.coachName,
      booking.customer?.memberType,
      booking.customer?.level,
      booking.tickets?.type,
      booking.tickets?.baseQuantity,
      booking.tickets?.additionalQuantity,
      booking.tickets?.totalQuantity,
      booking.pricing?.total,
      booking.paymentStatus,
      booking.bookingStatus,
      booking.payment?.mode,
      booking.payment?.txnid,
      booking.createdAt ? new Date(booking.createdAt).toISOString() : "",
    ]);

    const escapeCell = (value) => {
      let text = String(value ?? "");

      // Prevent spreadsheet formula injection.
      if (/^[\s]*[=+\-@]/.test(text)) {
        text = `'${text}`;
      }

      return `"${text.replace(/"/g, '""')}"`;
    };

    const csv = [columns, ...rows]
      .map((row) => row.map(escapeCell).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `kayapalat-bookings-page-${pagination.page}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  const navigation = [
    { label: "Overview", href: "/admin/dashboard" },
    { label: "Bookings", href: "/admin/dashboard/bookings", active: true },
    { label: "Pricing", href: "/admin/dashboard/pricing" },
    { label: "Settings", href: "/admin/dashboard/settings" },
  ];

  const from = bookings.length
    ? (pagination.page - 1) * pagination.limit + 1
    : 0;
  const to = (pagination.page - 1) * pagination.limit + bookings.length;

  const ticketLabel = (booking) =>
    `${booking.tickets?.type === "couple" ? "Couple" : "Single"}, ${
      booking.tickets?.totalQuantity || 0
    } ${(booking.tickets?.totalQuantity || 0) === 1 ? "attendee" : "attendees"}`;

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

        <nav className="flex gap-1 overflow-x-auto border-t border-[#eeeeea] px-5 py-2 md:hidden">
          {navigation.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium ${
                item.active ? "bg-[#1b1b21] text-white" : "text-[#6b6a75]"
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
              Bookings
            </h1>
            <p className="mt-1 text-[14px] text-[#6b6a75]">
              Search and review every registration.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={exportCSV}
              disabled={!bookings.length}
              className="flex h-9 items-center gap-2 rounded-lg border border-[#e4e3de] bg-white px-3 text-[13px] font-medium text-[#3b3a44] transition hover:border-[#c9c8c2] disabled:opacity-40"
            >
              <Download size={14} />
              <span className="hidden sm:inline">Export page</span>
              <span className="sm:hidden">Export</span>
            </button>

            <button
              onClick={() => loadBookings(pagination.page, true)}
              disabled={refreshing}
              aria-label="Refresh"
              className="flex h-9 items-center gap-2 rounded-lg bg-[#1b1b21] px-3 text-[13px] font-medium text-white transition hover:bg-black disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <form
          onSubmit={handleSearch}
          className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_180px_180px_auto]"
        >
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8d8c96]"
            />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search booking, name, email or mobile"
              className={`${fieldClass} pl-9`}
            />
          </div>

          <FilterSelect value={paymentStatus} onChange={setPaymentStatus}>
            <option value="">All payments</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </FilterSelect>

          <FilterSelect value={bookingStatus} onChange={setBookingStatus}>
            <option value="">All bookings</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </FilterSelect>

          <button
            type="submit"
            className="col-span-full h-10 rounded-lg bg-[#1b1b21] px-5 text-[14px] font-medium text-white transition hover:bg-black sm:col-span-2 lg:col-span-1"
          >
            Search
          </button>
        </form>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-[#f1c9c9] bg-[#fdf3f3] px-4 py-2.5 text-[13px] text-[#a12f2f]"
          >
            {error}
          </div>
        )}

        {/* Results */}
        <section className="overflow-hidden rounded-2xl border border-[#e4e3de] bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-[#eeeeea] px-4 py-3">
            <h2 className="text-[14px] font-semibold">
              {pagination.total}{" "}
              {pagination.total === 1 ? "booking" : "bookings"}
            </h2>
            <span className="text-[12px] text-[#8d8c96]">
              Page {pagination.page} of {pagination.totalPages || 1}
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-[240px] items-center justify-center">
              <LoaderCircle size={26} className="animate-spin text-[#8d8c96]" />
            </div>
          ) : bookings.length === 0 ? (
            <div className="px-4 py-14 text-center text-[13px] text-[#8d8c96]">
              <Ticket size={22} className="mx-auto mb-2 opacity-50" />
              No bookings match these filters.
            </div>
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
                      <th className="px-4 py-2.5 font-medium">Booking</th>
                      <th className="px-4 py-2.5 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1f1ee]">
                    {bookings.map((booking) => (
                      <tr
                        key={booking.bookingId}
                        onClick={() => setSelected(booking)}
                        className="cursor-pointer text-[13px] transition hover:bg-[#fafaf8]"
                      >
                        <td className="px-4 py-3 font-medium">
                          {booking.bookingId}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">
                            {booking.customer?.fullName || "—"}
                          </p>
                          <p className="text-[12px] text-[#8d8c96]">
                            {booking.customer?.mobile || "—"}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-[#55545e]">
                          {ticketLabel(booking)}
                        </td>
                        <td className="px-4 py-3 font-medium tabular-nums">
                          {formatPrice(booking.pricing?.total)}
                        </td>
                        <td className="px-4 py-3">
                          <Status
                            value={booking.paymentStatus}
                            styles={paymentStyles}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Status
                            value={booking.bookingStatus}
                            styles={bookingStyles}
                          />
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
                  <li key={booking.bookingId}>
                    <button
                      onClick={() => setSelected(booking)}
                      className="block w-full px-4 py-3 text-left active:bg-[#fafaf8]"
                    >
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
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Status
                          value={booking.paymentStatus}
                          styles={paymentStyles}
                        />
                        <Status
                          value={booking.bookingStatus}
                          styles={bookingStyles}
                        />
                      </div>
                      <p className="mt-2 text-[12px] text-[#8d8c96]">
                        {ticketLabel(booking)} · {formatDate(booking.createdAt)}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* Pagination */}
          <div className="flex items-center justify-between gap-3 border-t border-[#eeeeea] px-4 py-3">
            <p className="text-[12px] text-[#8d8c96]">
              {from}–{to} of {pagination.total}
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => loadBookings(pagination.page - 1)}
                disabled={pagination.page <= 1 || loading}
                className="flex h-8 items-center gap-1 rounded-lg border border-[#e4e3de] px-2.5 text-[13px] font-medium transition hover:border-[#c9c8c2] disabled:opacity-40"
              >
                <ChevronLeft size={14} />
                Previous
              </button>

              <button
                onClick={() => loadBookings(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages || loading}
                className="flex h-8 items-center gap-1 rounded-lg border border-[#e4e3de] px-2.5 text-[13px] font-medium transition hover:border-[#c9c8c2] disabled:opacity-40"
              >
                Next
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Booking detail: bottom sheet on mobile, centered dialog on desktop */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 sm:items-center sm:p-4"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-detail-title"
            className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white sm:rounded-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sticky top-0 z-10 border-b border-[#eeeeea] bg-white px-5 pb-3 pt-3 sm:pt-4">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#dddcd6] sm:hidden" />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2
                    id="booking-detail-title"
                    className="text-[17px] font-semibold"
                  >
                    {selected.customer?.fullName || "Booking"}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#8d8c96]">
                    {selected.bookingId}
                  </p>
                </div>

                <button
                  onClick={() => setSelected(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f4f1]"
                  aria-label="Close booking details"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Status
                  value={selected.paymentStatus}
                  styles={paymentStyles}
                />
                <Status
                  value={selected.bookingStatus}
                  styles={bookingStyles}
                />
                <span className="ml-auto text-[17px] font-semibold tabular-nums">
                  {formatPrice(selected.pricing?.total)}
                </span>
              </div>
            </div>

            <div className="space-y-5 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              <DetailGrid
                title="Customer"
                items={[
                  ["Email", selected.customer?.email],
                  ["Mobile", selected.customer?.mobile],
                  ["City", selected.customer?.city],
                  ["State", selected.customer?.state],
                  ["Club", selected.customer?.clubName],
                  ["Coach", selected.customer?.coachName],
                  ["Membership", selected.customer?.memberType],
                  ["Level", selected.customer?.level],
                  ["Spouse", selected.customer?.spouseName],
                ]}
              />

              <div className="border-t border-[#eeeeea] pt-5">
                <DetailGrid
                  title="Ticket and payment"
                  breakAll
                  items={[
                    [
                      "Ticket type",
                      selected.tickets?.type === "couple" ? "Couple" : "Single",
                    ],
                    ["Total attendees", selected.tickets?.totalQuantity],
                    ["Base quantity", selected.tickets?.baseQuantity],
                    [
                      "Additional tickets",
                      selected.tickets?.additionalQuantity,
                    ],
                    ["Pricing phase", selected.pricing?.phase?.name],
                    ["Payment mode", selected.payment?.mode],
                    ["PayU transaction ID", selected.payment?.txnid],
                    ["PayU payment ID", selected.payment?.mihpayid],
                    ["Paid at", formatDate(selected.paidAt)],
                  ]}
                />
              </div>

              {selected.duplicateReviewRequired && (
                <div className="flex gap-2.5 rounded-xl border border-[#efdfb8] bg-[#fdf8ea] px-4 py-3 text-[13px] text-[#7a5b10]">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                  This booking is flagged for duplicate review.
                </div>
              )}

              <p className="border-t border-[#eeeeea] pt-4 text-[12px] text-[#8d8c96]">
                Created {formatDate(selected.createdAt)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}