"use client";                                                   // uses hooks, browser APIs, and useSearchParams
import { useState, useEffect }    from "react";                   // component state + mount effect
import { useRouter, useSearchParams } from "next/navigation";     // URL params + navigation
import Link                       from "next/link";               // back-to-login link
import { getSupabaseBrowser }     from "@/lib/supabase/browser"; // browser-side Supabase client
import { btnClass, cardClass, errorClass, inputClass, labelClass, linkClass, quietClass } from "@/components/auth/auth-styles"; // shared look

// ── ResetPasswordForm — PKCE code exchange + new password form ────────────────
// Mount: reads ?code= from URL, calls exchangeCodeForSession to establish session.
// Submit: calls updateUser({ password }) and redirects to dashboard on success.
export function ResetPasswordForm() {
  const router       = useRouter();                               // for redirect to dashboard on success
  const searchParams = useSearchParams();                         // read ?code= from URL

  // ── State — exchange errors and form errors tracked separately ─────────────
  // Exchange error: fired when the PKCE code itself is invalid/expired → no form shown.
  // Form error: fired by password mismatch or updateUser failure → form stays visible.
  const [password,       setPassword]       = useState("");                     // new password input
  const [confirm,        setConfirm]        = useState("");                     // confirm password input
  const [loading,        setLoading]        = useState(false);                  // disables button during updateUser
  const [exchanging,     setExchanging]     = useState(true);                   // true while exchangeCodeForSession runs
  const [exchangeError,  setExchangeError]  = useState<string | null>(null);   // code exchange failure message
  const [formError,      setFormError]      = useState<string | null>(null);   // password validation or updateUser error
  const [success,        setSuccess]        = useState(false);                  // true after password updated

  // ── Effect: exchange PKCE code for a session on mount ─────────────────────
  // All setState calls live inside the async IIFE — avoids the lint rule that
  // flags synchronous setState in an effect body (react-hooks/set-state-in-effect).
  useEffect(() => {
    void (async () => {
      const code = searchParams.get("code");                     // PKCE recovery code from Supabase email link

      if (!code) {
        setExchangeError("This link does not work. Please ask for a new one."); // no code → broken link
        setExchanging(false);                                    // stop loading state
        return;
      }

      const supabase = getSupabaseBrowser();                     // browser Supabase client
      const { error: exchangeErr } =
        await supabase.auth.exchangeCodeForSession(code);        // exchange PKCE code → JWT session cookie
      if (exchangeErr) {
        setExchangeError("This link is too old. Please ask for a new one."); // code invalid or stale
      }
      setExchanging(false);                                      // reveal the password form (or exchange error)
    })();
  }, [searchParams]);                                            // searchParams stable across renders

  // ── Submit: update password via Supabase Auth ──────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();                                          // prevent native form navigation

    if (password !== confirm) {
      setFormError("Passwords do not match.");                   // client-side mismatch check
      return;
    }
    if (password.length < 8) {
      setFormError("Password must be at least 8 characters.");  // enforce minimum length
      return;
    }

    setLoading(true);                                            // disable button during request
    setFormError(null);                                          // clear previous form error

    const supabase = getSupabaseBrowser();                       // browser client for updateUser
    const { error: updateError } = await supabase.auth.updateUser({ password }); // set new password

    if (updateError) {
      setFormError(updateError.message);                         // surface Supabase error (e.g. same password)
      setLoading(false);                                         // re-enable button
      return;
    }

    setSuccess(true);                                            // show success state
    setTimeout(() => router.push("/dashboard"), 2000);          // redirect to dashboard after brief pause
  }

  // ── Loading: code exchange in progress ─────────────────────────────────────
  if (exchanging) {
    return (
      <div className={cardClass}>
        <p className={`${quietClass} text-center py-4`}>
          Checking your link…
        </p>
      </div>
    );
  }

  // ── Exchange failed: link is broken or expired — show error only, no form ──
  if (exchangeError) {
    return (
      <div className={cardClass}>
        <div role="alert" className={errorClass}>
          {exchangeError}
        </div>
        <Link
          href="/login"
          className={`${linkClass} text-sm text-center`}
        >
          ← Back to sign in
        </Link>
      </div>
    );
  }

  // ── Success: password updated ──────────────────────────────────────────────
  if (success) {
    return (
      <div className={`${cardClass} text-center`}>
        <div className="text-3xl mb-3" aria-hidden="true">✅</div>  {/* decorative icon */}
        <p className="text-[#5ff0c0] font-semibold">Your new password is saved</p>
        <p className={quietClass}>Opening your dashboard…</p>
      </div>
    );
  }

  // ── Default: new password form (exchange succeeded, not yet submitted) ──────
  return (
    <form onSubmit={handleSubmit} className={cardClass} noValidate>

      {/* New password field */}
      <div className="flex flex-col gap-1">
        <label htmlFor="new-password" className={labelClass}>
          New password
        </label>
        <input
          id="new-password"
          type="password"
          required
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}           // controlled new password input
          className={inputClass}
        />
      </div>

      {/* New password again field */}
      <div className="flex flex-col gap-1">
        <label htmlFor="confirm-password" className={labelClass}>
          New password again
        </label>
        <input
          id="confirm-password"
          type="password"
          required
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}            // controlled confirm input
          className={inputClass}
        />
      </div>

      {/* Form error — password mismatch or updateUser failure */}
      {formError && (
        <div role="alert" className={errorClass}>
          {formError}
        </div>
      )}

      {/* Save new password button */}
      <button
        type="submit"
        disabled={loading || !password || !confirm}
        className={btnClass}
      >
        {loading ? "Saving…" : "Save new password"}
      </button>

      {/* Back to sign in */}
      <Link
        href="/login"
        className={`${quietClass} text-xs text-center hover:text-white transition-colors`}
      >
        ← Back to sign in
      </Link>

    </form>
  );
}
