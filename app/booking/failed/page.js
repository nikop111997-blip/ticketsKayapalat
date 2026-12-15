import Link from "next/link";
import { X } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function BookingFailedPage({ searchParams }) {
  const params = await searchParams;
 
  const bookingId =
    typeof params?.bookingId === "string" ? params.bookingId : "";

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
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fdeeee] text-[#a12f2f]">
            <X size={22} strokeWidth={2.5} />
          </div>

          <h1 className="mt-5 text-[24px] font-semibold leading-tight tracking-tight sm:text-[28px]">
            Your payment didn&rsquo;t go through
          </h1>

          <p className="mt-2 text-[14px] leading-relaxed text-[#6b6a75]">
            The payment was cancelled or couldn&rsquo;t be completed, so your
            seats are not confirmed yet. You can try again from the booking
            page.
          </p>

          {bookingId && (
            <div className="mt-6 rounded-2xl border border-[#e4e3de] bg-white px-4 py-3.5">
              <p className="text-[12px] text-[#8d8c96]">Booking reference</p>
              <p className="mt-0.5 break-all text-[17px] font-semibold tracking-tight">
                {bookingId}
              </p>
            </div>
          )}

          <div className="mt-3 rounded-2xl border border-[#efdfb8] bg-[#fdf8ea] px-4 py-3.5 text-[13px] leading-relaxed text-[#7a5b10]">
            <p className="font-semibold">Money deducted?</p>
            <p className="mt-0.5">
              Don&rsquo;t pay again straight away. Banks and PayU can take a
              little while to update the status. If the amount was debited,
              contact the event team with your booking reference.
            </p>
          </div>

          <Link
            href="/"
            className="mt-6 flex h-11 w-full items-center justify-center rounded-xl bg-[#1b1b21] text-[15px] font-semibold text-white transition hover:bg-black"
          >
            Back to booking page
          </Link>
        </div>
      </div>

      <footer className="pb-6 text-center text-[12px] text-[#8d8c96]">
        © 2027 Kayapalat Academy. All rights reserved.
      </footer>
    </main>
  );
}