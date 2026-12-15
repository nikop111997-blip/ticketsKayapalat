import Link from "next/link";
import { Check, Clock3 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function BookingSuccessPage({ searchParams }) {
  const params = await searchParams;

  const bookingId =
    typeof params?.bookingId === "string" ? params.bookingId : "";

  const status =
    typeof params?.status === "string" ? params.status : "success";

  const isPending = status === "pending";

  return (
    <main className="flex min-h-screen flex-col bg-[#fafaf8] text-[#1b1b21] font-sans">
      <header className="border-b border-[#eeeeea] bg-white">
        <div className="mx-auto flex h-14 max-w-[1120px] items-center px-5 sm:px-8">
          <Link href="/" className="text-[17px] font-semibold tracking-tight">
            Kayapalat Academy
          </Link>
        </div>
      </header>

      <div className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-full ${
              isPending
                ? "bg-[#fdf4e0] text-[#8a6212]"
                : "bg-[#e9f6ef] text-[#1f7a52]"
            }`}
          >
            {isPending ? (
              <Clock3 size={22} />
            ) : (
              <Check size={22} strokeWidth={2.5} />
            )}
          </div>

          <h1 className="mt-5 text-[24px] font-semibold leading-tight tracking-tight sm:text-[28px]">
            {isPending
              ? "We're confirming your payment"
              : "You're booked for June 2027"}
          </h1>

          <p className="mt-2 text-[14px] leading-relaxed text-[#6b6a75]">
            {isPending
              ? "PayU hasn't confirmed the payment yet. The status usually updates within a short while. Please don't pay again for the same booking."
              : "Your payment was received. Thank you for registering for Kayapalat Academy."}
          </p>

          {/* Reference card, styled like the pass on the booking page */}
          {bookingId && (
            <div className="mt-6 overflow-hidden rounded-2xl border border-[#e4e3de] bg-white">
              <div
                className={`h-12 ${
                  isPending
                    ? "bg-[linear-gradient(120deg,#fdf0cf_0%,#ffe9d6_100%)]"
                    : "bg-[linear-gradient(120deg,#e6e1ff_0%,#fbe3ea_55%,#ffe9d6_100%)]"
                }`}
              />
              <div className="px-4 pb-4 pt-3">
                <p className="text-[12px] text-[#8d8c96]">Booking reference</p>
                <p className="mt-0.5 break-all text-[20px] font-semibold tracking-tight">
                  {bookingId}
                </p>

                <div className="mt-3 flex items-center justify-between border-t border-[#eeeeea] pt-3 text-[13px]">
                  <span className="text-[#8d8c96]">Event</span>
                  <span className="font-medium">
                    Kayapalat Academy, June 2027
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 text-[13px]">
                  <span className="text-[#8d8c96]">Payment</span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium ${
                      isPending
                        ? "bg-[#fdf4e0] text-[#8a6212]"
                        : "bg-[#e9f6ef] text-[#1f7a52]"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isPending ? "bg-[#d99a1f]" : "bg-[#1f8a5b]"
                      }`}
                    />
                    {isPending ? "Pending" : "Paid"}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="mt-3 rounded-2xl border border-[#e4e3de] bg-white px-4 py-3.5 text-[13px] leading-relaxed text-[#55545e]">
            {isPending ? (
              <>
                <p className="font-semibold text-[#1b1b21]">
                  Keep your booking reference
                </p>
                <p className="mt-0.5">
                  Your booking updates automatically after PayU verifies the
                  payment. Share the reference with the event team if you need
                  help.
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold text-[#1b1b21]">
                  Save your booking reference
                </p>
                <p className="mt-0.5">
                  Keep it handy in case you need to contact the event team.
                </p>
              </>
            )}
          </div>

          <Link
            href="/"
            className="mt-6 flex h-11 w-full items-center justify-center rounded-xl bg-[#1b1b21] text-[15px] font-semibold text-white transition hover:bg-black"
          >
            Back to home
          </Link>
        </div>
      </div>

      <footer className="pb-6 text-center text-[12px] text-[#8d8c96]">
        © 2027 Kayapalat Academy. All rights reserved.
      </footer>
    </main>
  );
}