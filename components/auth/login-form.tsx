"use client";                                                   // uses hooks + browser APIs — client component only
import { useState }           from "react";                       // component state
import { useRouter }          from "next/navigation";             // client-side navigation
import Link                   from "next/link";                   // home link (prefetch-safe)
import { getSupabaseBrowser } from "@/lib/supabase/browser";     // browser-side Supabase client
import { btnClass, cardClass, errorClass, headingClass, inputClass, labelClass, linkClass, quietClass } from "@/components/auth/auth-styles"; // shared look

// ── Mode — controls which view the card shows ─────────────────────────────────
type Mode = "signin" | "forgot" | "forgot-sent";                  // three distinct card states

interface LoginFormProps {
  next: string;                                                   // redirect path after successful sign-in
}

// ── LoginForm — sign-in card with inline forgot-password flow ─────────────────
export function LoginForm({ next }: LoginFormProps) {
  const router = useRouter();                                     // for redirect after sign-in

  // ── Shared state ──────────────────────────────────────────────────────────
  const [mode,     setMode]     = useState<Mode>("signin");       // current card view
  const [email,    setEmail]    = useState("");                   // controlled email input (shared across modes)
  const [password, setPassword] = useState("");                   // controlled password input (signin only)
  const [loading,  setLoading]  = useState(false);               // disables button during async request
  const [error,    setError]    = useState<string | null>(null); // error message displayed below form

  // ── Sign-in submit ─────────────────────────────────────────────────────────
  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();                                           // prevent native form navigation
    setLoading(true);                                             // disable button immediately
    setError(null);                                               // clear previous error

    const supabase = getSupabaseBrowser();                        // get browser Supabase client
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,                                                      // from controlled input
      password,                                                   // from controlled input
    });

    if (authError) {
      setError("The email or password is not correct.");                     // generic — never reveal which field is wrong
      setLoading(false);                                          // re-enable button on failure
      return;
    }

    router.push(next);                                            // navigate to intended destination
    router.refresh();                                             // force Server Component re-render with new session
  }

  // ── Forgot password submit ────────────────────────────────────────────────
  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();                                           // prevent native form navigation
    setLoading(true);                                             // disable button immediately
    setError(null);                                               // clear previous error

    const supabase = getSupabaseBrowser();                        // get browser Supabase client
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,    // PKCE callback lands on /reset-password
    });

    if (resetError) {
      setError("The email could not be sent. Please try again in a few minutes.");        // generic error — avoids email enumeration
      setLoading(false);                                          // re-enable button on failure
      return;
    }

    setMode("forgot-sent");                                       // show success message
    setLoading(false);                                            // restore button state
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  function switchToForgot() {
    setError(null);                                               // clear sign-in errors before switching views
    setMode("forgot");                                            // show forgot-password email input
  }

  function switchToSignIn() {
    setError(null);                                               // clear forgot-password errors before switching
    setMode("signin");                                            // return to sign-in view
  }

  // ── Error block ────────────────────────────────────────────────────────────
  const errorBlock = error && (
    <div role="alert" className={errorClass}>
      {error}
    </div>
  );

  // ── Mode: forgot-sent — success state ──────────────────────────────────────
  if (mode === "forgot-sent") {
    return (
      <div className={cardClass}>

        {/* Success icon + heading */}
        <div className="text-center">
          <div className="text-3xl mb-3" aria-hidden="true">📬</div>  {/* decorative email icon */}
          <h2 className={headingClass}>
            Check your email
          </h2>
          <p className={`${quietClass} mt-1`}>
            If this address has an account, we sent a link to <strong className="text-white">{email}</strong>
          </p>
        </div>

        {/* Back to sign-in link */}
        <button
          type="button"
          onClick={switchToSignIn}
          className={`${linkClass} text-sm text-center`}
        >
          ← Back to sign in
        </button>

        {/* Home link */}
        <Link
          href="/"
          className={`${quietClass} text-xs text-center hover:text-white transition-colors`}
        >
          ← Back to StayOps
        </Link>

      </div>
    );
  }

  // ── Mode: forgot — email + reset request ──────────────────────────────────
  if (mode === "forgot") {
    return (
      <form onSubmit={handleForgotPassword} className={cardClass} noValidate>

        {/* Card heading */}
        <div>
          <h2 className={headingClass}>
            Choose a new password
          </h2>
          <p className={`${quietClass} mt-1`}>
            We send you an email with a link to choose a new password
          </p>
        </div>

        {/* Email field — pre-filled if user typed it on sign-in view */}
        <div className="flex flex-col gap-1">
          <label htmlFor="reset-email" className={labelClass}>
            Email
          </label>
          <input
            id="reset-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}            // update shared email state
            className={inputClass}
          />
        </div>

        {errorBlock}                                              {/* inline error if reset request fails */}

        {/* Send the link button */}
        <button
          type="submit"
          disabled={loading || !email}
          className={btnClass}
        >
          {loading ? "Sending…" : "Send the link"}
        </button>

        {/* Back to sign-in — inline link, no page navigation */}
        <button
          type="button"
          onClick={switchToSignIn}
          className={`${linkClass} text-sm text-center`}
        >
          ← Back to sign in
        </button>

        {/* Home link */}
        <Link
          href="/"
          className={`${quietClass} text-xs text-center hover:text-white transition-colors`}
        >
          ← Back to StayOps
        </Link>

      </form>
    );
  }

  // ── Mode: signin (default) — email + password + forgot link ──────────────
  return (
    <form onSubmit={handleSignIn} className={cardClass} noValidate>

      {/* Card heading */}
      <div>
        <h2 className={headingClass}>
          Sign in
        </h2>
        <p className={`${quietClass} mt-1`}>Your bookings, conflicts and reports in one place</p>
      </div>

      {/* Email field */}
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}              // update shared email state
          className={inputClass}
        />
      </div>

      {/* Password field + forgot-password link */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <label htmlFor="password" className={labelClass}>
            Password
          </label>
          <button
            type="button"
            onClick={switchToForgot}
            className={`${linkClass} text-xs`}
          >
            Forgot password?
          </button>                                               {/* triggers inline forgot-password view */}
        </div>
        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}           // controlled password input
          className={inputClass}
        />
      </div>

      {errorBlock}                                                {/* inline error if sign-in fails */}

      {/* Sign in button */}
      <button
        type="submit"
        disabled={loading || !email || !password}
        className={btnClass}
      >
        {loading ? "Signing in…" : "Sign in"}
      </button>

      {/* Home link — bottom of card */}
      <Link
        href="/"
        className={`${quietClass} text-xs text-center hover:text-white transition-colors`}
      >
        ← Back to StayOps
      </Link>

    </form>
  );
}
