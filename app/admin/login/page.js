"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff, LoaderCircle } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | loading | success
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setStatus("loading");
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Login failed");
      }

      setStatus("success");
      await new Promise((resolve) => setTimeout(resolve, 600));

      router.replace("/admin/dashboard");
      router.refresh();
    } catch (err) {
      setError(err.message || "Unable to log in");
      setStatus("idle");
    }
  }

  const loading = status === "loading";
  const success = status === "success";

  return (
    <main className="flex min-h-screen flex-col bg-[#fafaf8] text-[#1b1b21] font-sans">
      <header className="border-b border-[#eeeeea] bg-white">
        <div className="mx-auto flex h-14 max-w-[1120px] items-center px-5 sm:px-8">
          <span className="flex items-baseline gap-2">
            <span className="text-[17px] font-semibold tracking-tight">
              Kayapalat Academy
            </span>
            <span className="text-[13px] text-[#8d8c96]">Admin</span>
          </span>
        </div>
      </header>

      <div className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <h1 className="text-[24px] font-semibold leading-tight tracking-tight">
            Log in to admin
          </h1>
          <p className="mt-1 text-[14px] text-[#6b6a75]">
            Enter the admin password to manage June 2027 bookings.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-6 rounded-2xl border border-[#e4e3de] bg-white p-5"
          >
            <label
              htmlFor="password"
              className="mb-1 block text-[12px] font-medium text-[#55545e]"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                }}
                placeholder="Enter your password"
                disabled={loading || success}
                className="h-11 w-full rounded-lg border border-[#e4e3de] bg-white pl-3 pr-11 text-[14px] outline-none transition placeholder:text-[#a9a8b0] focus:border-[#1b1b21] focus:ring-4 focus:ring-[#1b1b21]/5 disabled:opacity-60"
                required
                maxLength={1024}
                autoFocus
              />

              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#8d8c96] transition hover:bg-[#f4f4f1]"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-3 rounded-lg border border-[#f1c9c9] bg-[#fdf3f3] px-3 py-2 text-[13px] text-[#a12f2f]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || success || !password}
              className={`mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-semibold text-white transition-colors duration-300 disabled:cursor-not-allowed ${
                success
                  ? "bg-[#1f8a5b]"
                  : "bg-[#1b1b21] hover:bg-black disabled:opacity-60"
              }`}
            >
              {loading && (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Checking…
                </>
              )}
              {success && (
                <>
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/25">
                    <Check size={13} strokeWidth={3} />
                  </span>
                  Welcome back
                </>
              )}
              {status === "idle" && "Log in"}
            </button>
          </form>
        </div>
      </div>

      <footer className="pb-6 text-center text-[12px] text-[#8d8c96]">
        © 2027 Kayapalat Academy. All rights reserved.
      </footer>
    </main>
  );
}