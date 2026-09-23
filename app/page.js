"use client";

import React, { useEffect, useState } from "react";

import {
  Calendar,
  Clock,
  Hourglass,
  User,
  Globe,
  Music,
  MapPin,
  MapPinned,
  Share2,
  ChevronLeft,
  X,
  ThumbsUp,
  Ticket,
  ExternalLink,
  Moon,
  Sun,
} from "lucide-react";

/* =========================================================
   API
========================================================= */

const EVENT_API =
  "https://admin.kayapalat.in/api/events/front";

/* =========================================================
   EDITOR JS RENDERER
========================================================= */

function EditorContent({ data }) {
  if (!data?.blocks?.length) {
    return null;
  }

  return (
    <div className="space-y-4">
      {data.blocks.map((block, index) => {
        const key = block.id || index;

        switch (block.type) {
          /* ================= HEADER ================= */

          case "header": {
            const level = Math.min(
              Math.max(Number(block.data?.level || 2), 1),
              6
            );

            const Tag = `h${level}`;

            return (
              <Tag
                key={key}
                className={
                  level === 1
                    ? "text-3xl font-bold text-gray-900 dark:text-white"
                    : level === 2
                    ? "text-2xl font-bold text-gray-900 dark:text-white"
                    : "text-xl font-bold text-gray-900 dark:text-white"
                }
                dangerouslySetInnerHTML={{
                  __html: block.data?.text || "",
                }}
              />
            );
          }

          /* ================= PARAGRAPH ================= */

          case "paragraph":
            return (
              <p
                key={key}
                className="text-gray-700 dark:text-gray-300 leading-7"
                dangerouslySetInnerHTML={{
                  __html: block.data?.text || "",
                }}
              />
            );

          /* ================= QUOTE ================= */

          case "quote":
            return (
              <blockquote
                key={key}
                className="border-l-4 border-[#0A3D6D] dark:border-blue-400 pl-4 py-2 text-gray-600 dark:text-gray-300 italic"
              >
                <div
                  dangerouslySetInnerHTML={{
                    __html: block.data?.text || "",
                  }}
                />

                {block.data?.caption && (
                  <footer className="mt-2 text-sm not-italic text-gray-500 dark:text-gray-500">
                    {block.data.caption}
                  </footer>
                )}
              </blockquote>
            );

          /* ================= LIST ================= */

          case "list": {
            const items = block.data?.items || [];

            const ListTag =
              block.data?.style === "ordered"
                ? "ol"
                : "ul";

            return (
              <ListTag
                key={key}
                className={
                  block.data?.style === "ordered"
                    ? "list-decimal pl-6 space-y-2 text-gray-700 dark:text-gray-300"
                    : "list-disc pl-6 space-y-2 text-gray-700 dark:text-gray-300"
                }
              >
                {items.map((item, itemIndex) => (
                  <li key={itemIndex}>
                    <span
                      dangerouslySetInnerHTML={{
                        __html:
                          typeof item === "string"
                            ? item
                            : item?.content || "",
                      }}
                    />

                    {item?.items?.length > 0 && (
                      <ul className="list-disc pl-6 mt-2 space-y-1">
                        {item.items.map(
                          (child, childIndex) => (
                            <li key={childIndex}>
                              <span
                                dangerouslySetInnerHTML={{
                                  __html:
                                    typeof child === "string"
                                      ? child
                                      : child?.content || "",
                                }}
                              />
                            </li>
                          )
                        )}
                      </ul>
                    )}
                  </li>
                ))}
              </ListTag>
            );
          }

          /* ================= CHECKLIST ================= */

          case "checklist":
            return (
              <div
                key={key}
                className="space-y-2"
              >
                {(block.data?.items || []).map(
                  (item, itemIndex) => (
                    <div
                      key={itemIndex}
                      className="flex items-start gap-3"
                    >
                      <span
                        className={`mt-1 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          item.checked
                            ? "bg-green-500 border-green-500 text-white"
                            : "border-gray-300 dark:border-gray-600"
                        }`}
                      >
                        {item.checked && "✓"}
                      </span>

                      <span
                        className="text-gray-700 dark:text-gray-300"
                        dangerouslySetInnerHTML={{
                          __html: item.text || "",
                        }}
                      />
                    </div>
                  )
                )}
              </div>
            );

          /* ================= DELIMITER ================= */

          case "delimiter":
            return (
              <div
                key={key}
                className="py-3 text-center text-gray-400 dark:text-gray-500"
              >
                * * *
              </div>
            );

          /* ================= CODE ================= */

          case "code":
            return (
              <pre
                key={key}
                className="bg-gray-900 text-gray-100 rounded-xl p-4 overflow-x-auto text-sm"
              >
                <code>
                  {block.data?.code || ""}
                </code>
              </pre>
            );

          /* ================= IMAGE ================= */

          case "image":
            return (
              <figure key={key}>
                {block.data?.file?.url && (
                  <img
                    src={block.data.file.url}
                    alt={
                      block.data?.caption || ""
                    }
                    className="w-full rounded-xl"
                  />
                )}

                {block.data?.caption && (
                  <figcaption className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                    {block.data.caption}
                  </figcaption>
                )}
              </figure>
            );

          /* ================= EMBED ================= */

          case "embed":
            if (!block.data?.embed) {
              return null;
            }

            return (
              <div
                key={key}
                className="aspect-video overflow-hidden rounded-xl"
              >
                <iframe
                  src={block.data.embed}
                  title={
                    block.data?.caption ||
                    "Embedded content"
                  }
                  className="w-full h-full"
                  allowFullScreen
                />
              </div>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}

/* =========================================================
   TICKET DETAILS
   3 LINE PREVIEW + READ MORE
========================================================= */

function TicketDetails({ details }) {
  const [expanded, setExpanded] = useState(false);

  if (!details?.blocks?.length) {
    return null;
  }

  return (
    <div className="mt-4 border-t border-gray-100 dark:border-white/10 pt-4">
      <div
        className={
          expanded
            ? "text-sm"
            : "relative max-h-[84px] overflow-hidden text-sm"
        }
      >
        <EditorContent data={details} />

        {!expanded && (
          <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-white dark:from-[#111827] to-transparent pointer-events-none" />
        )}
      </div>

      <button
        type="button"
        onClick={() =>
          setExpanded((current) => !current)
        }
        className="mt-2 text-sm font-bold text-[#0A3D6D] dark:text-blue-400 hover:underline"
      >
        {expanded ? "Read less" : "Read more"}
      </button>
    </div>
  );
}

/* =========================================================
   FORMAT DATE
========================================================= */

function formatEventDate(dateValue) {
  if (!dateValue) {
    return {
      date: "",
      day: "",
    };
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return {
      date: dateValue,
      day: "",
    };
  }

  return {
    date: date.toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
      }
    ),

    day: date.toLocaleDateString(
      "en-IN",
      {
        weekday: "long",
      }
    ),
  };
}

/* =========================================================
   APP
========================================================= */

export default function App() {
  const [event, setEvent] = useState(null);
const [copied, setCopied] = useState(false);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [isBookingOpen, setIsBookingOpen] =
    useState(false);

  const [theme, setTheme] =
    useState("light");

  /* =========================================================
     LOAD API
  ========================================================= */

  useEffect(() => {
    async function loadEvent() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          EVENT_API,
          {
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            "Failed to fetch event"
          );
        }

        const data =
          await response.json();

        if (
          !data?.success ||
          !data?.event
        ) {
          setEvent(null);
          return;
        }

        setEvent(data.event);
      } catch (error) {
        console.error(
          "Event API Error:",
          error
        );

        setError(
          "Unable to load event. Please try again."
        );
      } finally {
        setLoading(false);
      }
    }

    loadEvent();
  }, []);

  /* =========================================================
     THEME
  ========================================================= */

  useEffect(() => {
    const root = document.documentElement;

    if (theme === "dark") {
      root.classList.add("dark");
      localStorage.setItem("event-theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("event-theme", "light");
    }
  }, [theme]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("event-theme");

    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
    }
  }, []);

  /* =========================================================
     OPEN BOOKING
  ========================================================= */

  const handleBookNow = () => {
    setIsBookingOpen(true);

    document.body.style.overflow =
      "hidden";
  };
  const handleCopyLink = async () => {
    const url = window.location.href;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = url;
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        textarea.style.top = "0";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }

      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Failed to copy link:", error);
      setCopied(false);
    }
  };
  /* =========================================================
     CLOSE BOOKING
  ========================================================= */

  const closeBooking = () => {
    setIsBookingOpen(false);

    document.body.style.overflow =
      "unset";
  };

  /* =========================================================
     TICKET BOOKING
  ========================================================= */

  const handleTicketBooking = (
    ticket
  ) => {
    if (!ticket?.bookingUrl) {
      return;
    }

    window.open(
      ticket.bookingUrl,
      "_blank",
      "noopener,noreferrer"
    );
  };

  /* =========================================================
     THEME TOGGLE
  ========================================================= */

  const toggleTheme = () => {
    setTheme((current) => {
      if (current === "dark") {
        return "light";
      }

      return "dark";
    });
  };

  /* =========================================================
     LOADING
  ========================================================= */

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] dark:bg-[#0B1120] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#0A3D6D] dark:border-blue-400 border-t-[#F9CF01] rounded-full animate-spin" />
      </div>
    );
  }

  /* =========================================================
     ERROR
  ========================================================= */

  if (error) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] dark:bg-[#0B1120] flex items-center justify-center px-4">
        <div className="text-center">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Something went wrong
          </h2>

          <p className="text-gray-500 dark:text-gray-400 mt-2">
            {error}
          </p>
        </div>
      </div>
    );
  }

  /* =========================================================
     NO EVENT
  ========================================================= */

  if (!event) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] dark:bg-[#0B1120] flex items-center justify-center px-4">
        <div className="text-center">
          <Ticket className="w-12 h-12 mx-auto text-gray-400 mb-4" />

          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            No active event
          </h2>

          <p className="text-gray-500 dark:text-gray-400 mt-2">
            There is currently no active event
            available.
          </p>
        </div>
      </div>
    );
  }

  /* =========================================================
     TICKETS
  ========================================================= */

  const tickets =
    Array.isArray(event.tickets)
      ? event.tickets.filter(
          (ticket) =>
            ticket.isActive !== false
        )
      : [];

  /* =========================================================
     DATES
  ========================================================= */

  const dates =
    Array.isArray(event.dates)
      ? event.dates
      : [];

  /* =========================================================
     UI
  ========================================================= */

  return (
    <div className="min-h-screen bg-[#F7F5F0] dark:bg-[#0B1120] text-[#0F172A] dark:text-white font-sans pb-24 lg:pb-0 transition-colors duration-300">

      {/* =====================================================
          NAVBAR
      ===================================================== */}

      <nav className="bg-[#0A3D6D] dark:bg-[#071D35] text-white h-[58px] flex items-center px-4 md:px-8 sticky top-0 z-40 shadow-sm">
        <div className="w-full max-w-7xl mx-auto flex justify-between items-center">

          <div className="flex items-center gap-2">
            <ChevronLeft className="w-6 h-6" />

            <span className="font-bold text-lg">
              Kayapalat Tickets
            </span>
          </div>

          <div className="flex items-center gap-3">

            {/* THEME */}

            <button
              onClick={toggleTheme}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              aria-label="Toggle theme"
            >
              <Sun className="w-4 h-4 hidden dark:block" />

              <Moon className="w-4 h-4 dark:hidden" />
            </button>

          </div>
        </div>
      </nav>

      {/* =====================================================
          MAIN
      ===================================================== */}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row gap-8 lg:gap-12">

        {/* =================================================
            LEFT
        ================================================= */}

        <div className="flex-1 space-y-10">

          {/* MOBILE TITLE */}

          <div className="flex justify-between items-start lg:hidden">

            <div>
              <p className="text-xs font-bold tracking-[0.18em] text-[#0A3D6D] dark:text-blue-400 mb-2">
                {event.subtitle}
              </p>

              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                {event.title}
              </h1>
            </div>

          <button
  type="button"
  onClick={handleCopyLink}
  className="px-2 py-2 bg-white dark:bg-[#111827] rounded-full shadow-sm flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
  aria-label="Copy page link"
>
  {copied ? (
    <>
      <span className="text-sm font-semibold text-green-600 dark:text-green-400">
        Copied
      </span>
    </>
  ) : (
    <>
      <Share2 className="w-4 h-4 text-[#0A3D6D] dark:text-blue-400" />
    </>
  )}
</button>

          </div>

          {/* HERO */}

          <div className="relative w-full aspect-video sm:aspect-[21/9] lg:aspect-[16/7] rounded-[24px] overflow-hidden">

            <img
              src={event.imageUrl}
              alt={event.title}
              className="w-full h-full object-cover"
            />

          </div>

          {/* TITLE */}

          <div className="space-y-6">

            <div className="hidden lg:flex justify-between">

              <div>
                <p className="text-sm font-bold tracking-[0.18em] text-[#0A3D6D] dark:text-blue-400 mb-2">
                  {event.subtitle}
                </p>

                <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
                  {event.title}
                </h1>
              </div>

              <button
                type="button"
                onClick={handleCopyLink}
                className="px-6 py-0 bg-white dark:bg-[#111827] rounded-full shadow-sm flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
                aria-label="Copy page link"
              >
                {copied ? (
                  <span className="text-sm font-semibold text-green-600 dark:text-green-400 px-1">
                    Copied
                  </span>
                ) : (
                  <Share2 className="w-5 h-5 text-[#0A3D6D] dark:text-blue-400" />
                )}
              </button>

            </div>

            {/* TAGS */}

            {event.tags?.length > 0 && (
              <div className="flex flex-wrap gap-2">

                {event.tags.map(
                  (tag, index) => (
                    <span
                      key={index}
                      className="bg-white dark:bg-[#111827] px-4 py-1.5 rounded-full text-sm font-semibold border border-gray-200 dark:border-white/10"
                    >
                      {tag}
                    </span>
                  )
                )}

              </div>
            )}


          </div>

          {/* =================================================
              LOCATION
          ================================================= */}

          <section>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Event Location
            </h2>

            <div className="bg-white dark:bg-[#111827] rounded-[22px] p-5 border border-gray-200 dark:border-white/10">

              <div className="flex flex-col sm:flex-row sm:items-center gap-4">

                <div className="w-12 h-12 rounded-xl bg-[#0A3D6D]/10 dark:bg-blue-400/10 flex items-center justify-center">
                  <MapPin className="w-6 h-6 text-[#0A3D6D] dark:text-blue-400" />
                </div>

                <div className="flex-1">

                  <h3 className="font-bold text-lg">
                    {event.venue}
                  </h3>

                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {event.location}
                  </p>

                </div>

                {event.mapsLink && (
                  <a
                    href={event.mapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 bg-[#0A3D6D] dark:bg-blue-500 text-white font-bold text-sm px-5 py-3 rounded-full"
                  >
                    <MapPinned className="w-4 h-4" />

                    View on Maps

                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}

              </div>

            </div>

          </section>

          {/* =================================================
              ABOUT EVENT
          ================================================= */}

          <section>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              About The Event
            </h2>

            <div className="bg-white dark:bg-[#111827] rounded-[22px] p-5 sm:p-6 border border-gray-200 dark:border-white/10">
              <EditorContent
                data={event.details}
              />
            </div>

          </section>

          {/* =================================================
              EVENT DATES
          ================================================= */}

          <section>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Event Dates
            </h2>

            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">

              {dates.map((date) => {

                const formatted =
                  formatEventDate(
                    date.date
                  );

                return (
                  <div
                    key={date.id || date._id}
                    className="bg-white dark:bg-[#111827] rounded-[20px] p-4 border border-gray-200 dark:border-white/10"
                  >

                    <div className="flex items-center gap-3">

                      <div className="w-10 h-10 rounded-xl bg-[#0A3D6D]/10 dark:bg-blue-400/10 flex items-center justify-center">

                        <Calendar className="w-5 h-5 text-[#0A3D6D] dark:text-blue-400" />

                      </div>

                      <div>

                        <p className="font-bold">
                          {formatted.date}
                        </p>

                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {formatted.day}
                          {" • "}
                          {date.time}
                        </p>

                      </div>

                    </div>

                  </div>
                );
              })}

            </div>

          </section>

          {/* =================================================
              EVENT INFORMATION
          ================================================= */}

          <section>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Event Information
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">

              <InfoCard
                icon={<Hourglass />}
                label="Duration"
                value={event.duration}
              />

              <InfoCard
                icon={<User />}
                label="Age Limit"
                value={event.ageLimit}
              />

              <InfoCard
                icon={<Globe />}
                label="Language"
                value={event.language}
              />

              <InfoCard
                icon={<Music />}
                label="Genre"
                value={event.genre}
              />

            </div>

          </section>

        </div>

        {/* =================================================
            DESKTOP SIDEBAR
        ================================================= */}

        <aside className="hidden lg:block w-80 shrink-0">

          <div className="sticky top-24 bg-white dark:bg-[#111827] rounded-[24px] p-6 border border-gray-200 dark:border-white/10">

            <h3 className="text-xl font-bold mb-5">
              Event Details
            </h3>

            <div className="space-y-5 text-sm">

              <div className="flex gap-4">

                <Calendar className="w-5 h-5 text-[#0A3D6D] dark:text-blue-400" />

                <span>
                  {dates.length} Event Dates
                </span>

              </div>

              <div className="flex gap-4">

                <Clock className="w-5 h-5 text-[#0A3D6D] dark:text-blue-400" />

                <span>
                  {dates[0]?.time || "—"}
                </span>

              </div>

              <div className="flex gap-4">

                <Hourglass className="w-5 h-5 text-[#0A3D6D] dark:text-blue-400" />

                <span>
                  {event.duration}
                </span>

              </div>

              <div className="flex gap-4">

                <User className="w-5 h-5 text-[#0A3D6D] dark:text-blue-400" />

                <span>
                  {event.ageLimit}
                </span>

              </div>

              <div className="flex gap-4">

                <Globe className="w-5 h-5 text-[#0A3D6D] dark:text-blue-400" />

                <span>
                  {event.language}
                </span>

              </div>

              <div className="flex gap-4">

                <Music className="w-5 h-5 text-[#0A3D6D] dark:text-blue-400" />

                <span>
                  {event.genre}
                </span>

              </div>

              <div className="flex items-start gap-4">

                <MapPin className="w-5 h-5 text-[#0A3D6D] dark:text-blue-400" />

                <div>

                  <p className="font-semibold">
                    {event.venue}
                  </p>

                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {event.location}
                  </p>

                </div>

              </div>

            </div>

            <div className="border-t border-gray-200 dark:border-white/10 mt-6 pt-5">

              <p className="text-lg font-bold mb-4">
                {event.priceRange}
              </p>

              <button
                onClick={handleBookNow}
                className="w-full bg-[#F9CF01] text-[#111827] font-bold py-3 rounded-full"
              >
                Book Now
              </button>

            </div>

          </div>

        </aside>

      </main>

      {/* =====================================================
          MOBILE BOOK NOW BAR
      ===================================================== */}

      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-[#111827] border-t border-gray-200 dark:border-white/10 p-4 flex items-center justify-between">

        <div>

          <p className="text-lg font-bold">
            {event.priceRange}
          </p>

          <p className="text-xs text-green-500 font-semibold">
            Available
          </p>

        </div>

        <button
          onClick={handleBookNow}
          className="bg-[#F9CF01] text-[#111827] font-bold py-3 px-8 rounded-full"
        >
          Book Now
        </button>

      </div>

      {/* =====================================================
          BOOKING SCREEN
      ===================================================== */}

      {isBookingOpen && (

        <div className="fixed inset-0 z-[100] bg-[#F7F5F0] dark:bg-[#0B1120] overflow-y-auto">

          {/* HEADER */}

          <header className="sticky top-0 z-50 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-xl border-b border-gray-200 dark:border-white/10">

            <div className="max-w-7xl mx-auto h-[64px] px-4 sm:px-6 lg:px-8 flex items-center justify-between">

              <button
                onClick={closeBooking}
                className="flex items-center gap-2 font-semibold text-gray-800 dark:text-white hover:text-[#0A3D6D] dark:hover:text-blue-400"
              >
                <ChevronLeft className="w-5 h-5" />

                <span>
                  Back
                </span>
              </button>

              <div className="flex items-center gap-2">

                <Ticket className="w-5 h-5 text-[#0A3D6D] dark:text-blue-400" />

                <span className="font-bold">
                  Book Tickets
                </span>

              </div>

              <button
                onClick={closeBooking}
                className="w-9 h-9 rounded-full bg-gray-100 dark:bg-[#172033] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>

            </div>

          </header>

          {/* BOOKING CONTENT */}

          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">

            <div className="space-y-5">

              {/* EVENT HEADER */}

              <div className="bg-white dark:bg-[#111827] rounded-[22px] border border-gray-200 dark:border-white/10 overflow-hidden">

                <div className="flex flex-col sm:flex-row">

                  <div className="w-full sm:w-[220px] h-[155px] shrink-0">

                    <img
                      src={event.imageUrl}
                      alt={event.title}
                      className="w-full h-full object-cover"
                    />

                  </div>

                  <div className="p-4 sm:p-5 flex-1">

                    <p className="text-[11px] font-bold tracking-[0.18em] text-[#0A3D6D] dark:text-blue-400 uppercase">
                      {event.subtitle}
                    </p>

                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-1">
                      {event.title}
                    </h1>

                    <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-sm text-gray-600 dark:text-gray-400">

                      <div className="flex items-center gap-2">

                        <MapPin className="w-4 h-4 text-[#0A3D6D] dark:text-blue-400" />

                        {event.venue}

                      </div>

                      <div className="flex items-center gap-2">

                        <MapPinned className="w-4 h-4 text-[#0A3D6D] dark:text-blue-400" />

                        {event.location}

                      </div>

                    </div>

                    {event.mapsLink && (
                      <a
                        href={event.mapsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 mt-4 text-xs font-bold text-[#0A3D6D] dark:text-blue-400 hover:underline"
                      >
                        View on Google Maps

                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                  </div>

                </div>

              </div>

              {/* EVENT INFO */}

              <div className="bg-white dark:bg-[#111827] rounded-[20px] border border-gray-200 dark:border-white/10 p-4">

                <div className="flex flex-col lg:flex-row lg:items-center gap-4">

                  {/* DATES */}

                  <div className="flex-1">

                    <div className="flex items-center gap-2 mb-2">

                      <Calendar className="w-4 h-4 text-[#0A3D6D] dark:text-blue-400" />

                      <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        Event Dates
                      </p>

                    </div>

                    <div className="flex flex-wrap gap-2">

                      {dates.map((date) => {

                        const formatted =
                          formatEventDate(
                            date.date
                          );

                        return (
                          <div
                            key={
                              date.id ||
                              date._id
                            }
                            className="px-3 py-2 rounded-xl bg-[#F7F5F0] dark:bg-[#182235] text-xs"
                          >
                            <span className="font-bold">
                              {formatted.date}
                            </span>

                            <span className="text-gray-500 dark:text-gray-400 ml-1">
                              {date.time}
                            </span>
                          </div>
                        );
                      })}

                    </div>

                  </div>

                  <div className="hidden lg:block w-px h-12 bg-gray-200 dark:bg-white/10" />

                  {/* OTHER INFO */}

                  <div className="flex flex-wrap gap-4 text-xs text-gray-600 dark:text-gray-400">

                    <div className="flex items-center gap-1.5">

                      <Clock className="w-4 h-4 text-[#0A3D6D] dark:text-blue-400" />

                      {event.duration}

                    </div>

                    <div className="flex items-center gap-1.5">

                      <User className="w-4 h-4 text-[#0A3D6D] dark:text-blue-400" />

                      {event.ageLimit}

                    </div>

                    <div className="flex items-center gap-1.5">

                      <Globe className="w-4 h-4 text-[#0A3D6D] dark:text-blue-400" />

                      {event.language}

                    </div>

                    <div className="flex items-center gap-1.5">

                      <Music className="w-4 h-4 text-[#0A3D6D] dark:text-blue-400" />

                      {event.genre}

                    </div>

                  </div>

                </div>

              </div>

              {/* =================================================
                  TICKET CATEGORIES
              ================================================= */}

              <section>

                <div className="flex items-end justify-between mb-4">

                  <div>

                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                      Select Your Ticket
                    </h2>

                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      Choose a ticket category
                      to continue
                    </p>

                  </div>

                  <div className="hidden sm:block text-sm font-semibold text-gray-500 dark:text-gray-400">
                    {tickets.length}{" "}
                    Categories
                  </div>

                </div>

                <div className="grid md:grid-cols-2 gap-4">

                  {tickets.map(
                    (ticket) => (

                      <div
                        key={
                          ticket.id ||
                          ticket._id
                        }
                        className="bg-white dark:bg-[#111827] rounded-[20px] border border-gray-200 dark:border-white/10 p-4 sm:p-5 hover:border-[#0A3D6D]/40 dark:hover:border-blue-400/40 hover:shadow-md dark:hover:shadow-black/20 transition-all"
                      >

                        {/* TOP */}

                        <div className="flex items-start justify-between gap-4">

                          <div className="flex items-start gap-3">

                            <div className="w-10 h-10 rounded-xl bg-[#0A3D6D]/10 dark:bg-blue-400/10 flex items-center justify-center shrink-0">

                              <Ticket className="w-5 h-5 text-[#0A3D6D] dark:text-blue-400" />

                            </div>

                            <div>

                              <h3 className="font-bold text-gray-900 dark:text-white leading-tight">
                                {ticket.name}
                              </h3>

                              <p className="text-lg font-bold text-[#0A3D6D] dark:text-blue-400 mt-1">
                                ₹
                                {Number(
                                  ticket.price ||
                                    0
                                ).toLocaleString(
                                  "en-IN"
                                )}
                              </p>

                            </div>

                          </div>

                          {/* DESKTOP BOOK */}

                          <button
                            onClick={() =>
                              handleTicketBooking(
                                ticket
                              )
                            }
                            disabled={
                              !ticket.bookingUrl
                            }
                            className="hidden sm:flex items-center gap-1.5 bg-[#F9CF01] text-[#111827] font-bold text-sm px-4 py-2.5 rounded-full hover:brightness-105 active:scale-[0.97] transition-all shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Book Now

                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>

                        </div>

                        {/* DESCRIPTION */}

                        {ticket.description && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-4 leading-6">
                            {ticket.description}
                          </p>
                        )}

                        {/* SLOTS */}

                        {ticket.slots > 0 && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
                            {ticket.slots} slots
                            available
                          </p>
                        )}

                        {/* TICKET DETAILS */}

                        <TicketDetails
                          details={
                            ticket.details
                          }
                        />

                        {/* MOBILE BOOK */}

                        <button
                          onClick={() =>
                            handleTicketBooking(
                              ticket
                            )
                          }
                          disabled={
                            !ticket.bookingUrl
                          }
                          className="sm:hidden w-full mt-4 bg-[#F9CF01] text-[#111827] font-bold py-3 rounded-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Book Now

                          <ExternalLink className="w-4 h-4" />
                        </button>

                      </div>

                    )
                  )}

                </div>

              </section>

              {/* FOOTER */}

              <div className="text-center py-3">

                <p className="text-xs text-gray-400 dark:text-gray-500">
                  Select a ticket category to
                  continue to the booking
                  partner.
                </p>

              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}

/* =========================================================
   INFO CARD
========================================================= */

function InfoCard({
  icon,
  label,
  value,
}) {
  return (
    <div className="bg-white dark:bg-[#111827] rounded-[18px] p-4 border border-gray-200 dark:border-white/10">

      <div className="w-8 h-8 rounded-lg bg-[#0A3D6D]/10 dark:bg-blue-400/10 flex items-center justify-center text-[#0A3D6D] dark:text-blue-400 mb-3">

        {React.cloneElement(icon, {
          className: "w-4 h-4",
        })}

      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400">
        {label}
      </p>

      <p className="font-bold mt-1 text-gray-900 dark:text-white">
        {value || "—"}
      </p>

    </div>
  );
}