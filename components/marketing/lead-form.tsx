"use client";                                                    // useState, fetch, posthog are client-only
import { useState } from "react";                               // form state management
import { usePostHog } from "posthog-js/react";                  // PostHog event tracking hook

// ── Channel options for multi-select checkboxes ───────────
const CHANNELS = ["Airbnb", "Booking.com", "MakeMyTrip", "Direct", "Other"] as const;

// ── Property count options for select ────────────────────
const PROPERTY_COUNTS = ["1", "2–5", "6–15", "16+"] as const;

// ── Lead form props — UTM values from server component ───
interface LeadFormProps {
  utmSource?:   string;
  utmMedium?:   string;
  utmCampaign?: string;
}

// ── Lead capture form ─────────────────────────────────────
export function LeadForm({ utmSource, utmMedium, utmCampaign }: LeadFormProps) {
  const posthog = usePostHog();                                  // access PostHog client

  // ── Form field state ───────────────────────────────────
  const [email,         setEmail]         = useState("");        // required email field
  const [propertyCount, setPropertyCount] = useState("");        // optional select
  const [channels,      setChannels]      = useState<string[]>([]); // optional multi-select
  const [message,       setMessage]       = useState("");        // optional textarea

  // ── Submission state ───────────────────────────────────
  const [loading,   setLoading]   = useState(false);            // request in flight
  const [submitted, setSubmitted] = useState(false);            // success state
  const [error,     setError]     = useState<string | null>(null); // error message

  // ── Track form start on first input focus ─────────────
  const [formStarted, setFormStarted] = useState(false);
  function handleFormStart() {
    if (formStarted) return;
    setFormStarted(true);
    posthog?.capture("form_start", { field: "email" });         // PostHog: funnel step 3
  }

  // ── Toggle a channel checkbox ─────────────────────────
  function toggleChannel(ch: string) {
    setChannels((prev) =>
      prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch] // add or remove
    );
  }

  // ── Form submit handler ───────────────────────────────
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    posthog?.capture("form_submit_attempt", {
      has_property_count: !!propertyCount,
      channel_count:      channels.length,
    });                                                          // PostHog: funnel step 4

    // Read honeypot value from hidden input
    const form = e.currentTarget;
    const hp   = (form.elements.namedItem("hp") as HTMLInputElement)?.value ?? "";

    const payload = {
      email,
      propertyCount: propertyCount || undefined,               // omit if empty
      channelsUsed:  channels.length ? channels.join(",") : undefined, // comma-separated
      message:       message || undefined,
      utmSource,
      utmMedium,
      utmCampaign,
      posthogSession: posthog?.get_session_id() ?? undefined,  // PostHog session for funnel join
      source:         utmSource ? "paid" : "organic",          // infer source from UTM presence
      hp,                                                       // honeypot — server silently rejects if non-empty
    };

    const res  = await fetch("/api/leads", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(payload),
    });

    const data = await res.json() as { ok?: boolean; error?: string };

    if (res.status === 201 && data.ok) {
      setSubmitted(true);
      posthog?.capture("lead_created", {
        has_property_count: !!propertyCount,
        channel_count:      channels.length,
        has_message:        !!message,
      });                                                        // PostHog: funnel step 5 (conversion)
    } else if (res.status === 200) {
      setSubmitted(true);                                        // honeypot triggered — show success to bot
    } else {
      setError("Your request was not sent. Please try again in a few minutes.");
      posthog?.capture("form_error", { error_type: "api_error" }); // PostHog: error event
    }

    setLoading(false);
  }

  // ── Success state ─────────────────────────────────────
  if (submitted) {
    return (
      <div className="panel p-6 sm:p-8 text-center">
        <h3 className="font-[family-name:var(--font-poppins)] font-semibold text-[#13222e] text-xl mb-2">
          Thank you, we have your request
        </h3>
        <p className="quiet text-sm">
          We write to you within 2 days.
        </p>
      </div>
    );
  }

  return (
    <div className="panel p-6 sm:p-8">

      {/* Form heading */}
      <h2 className="font-[family-name:var(--font-poppins)] font-bold text-2xl text-[#13222e] mb-2">  {/* text-2xl fits on one line at card width */}
        Ask for access
      </h2>
      <p className="quiet text-sm mb-6">
        Leave your email and we write to you within 2 days. You don&apos;t have to buy anything.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>

        {/* Honeypot — hidden from humans, filled by bots */}
        <input
          name="hp"
          type="text"
          tabIndex={-1}                                          // skip in keyboard nav
          autoComplete="off"
          aria-hidden="true"
          className="sr-only"                                    // visually hidden via Tailwind
          defaultValue=""
        />

        {/* Your email (required) */}
        <div className="flex flex-col gap-1">
          <label htmlFor="email" className="text-sm font-medium text-[#13222e]">
            Your email <span className="text-[#a01a57]" aria-label="required">*</span>
          </label>
          <input
            id="email"
            type="email"
            name="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onFocus={handleFormStart}                            // trigger PostHog form_start event
            placeholder="you@company.com"
            className="rounded-lg border border-[#13425f]/40 bg-white px-3 py-2.5 text-sm text-[#13222e]
                       placeholder:text-[#5a6b7d] focus:outline-none focus:ring-2 focus:ring-[#0b5f88]/30
                       focus:border-[#0b5f88] transition-all duration-150"
          />
        </div>

        {/* Property count (optional) */}
        <div className="flex flex-col gap-1">
          <label htmlFor="propertyCount" className="text-sm font-medium text-[#13222e]">
            How many homes do you rent out? <span className="quiet font-normal">(optional)</span>
          </label>
          <select
            id="propertyCount"
            name="propertyCount"
            value={propertyCount}
            onChange={(e) => setPropertyCount(e.target.value)}
            className="rounded-lg border border-[#13425f]/40 bg-white px-3 py-2.5 text-sm text-[#13222e]
                       focus:outline-none focus:ring-2 focus:ring-[#0b5f88]/30 focus:border-[#0b5f88]
                       transition-all duration-150"
          >
            <option value="">Choose a number</option>
            {PROPERTY_COUNTS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Channels used (optional multi-select) */}
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-[#13222e]">
            Where do your guests book? <span className="quiet font-normal">(optional)</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {CHANNELS.map((ch) => (
              <label
                key={ch}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm cursor-pointer
                            transition-all duration-200 select-none
                            focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#0b5f88]
                            ${channels.includes(ch) ? "border-[#0b5f88] bg-[#0b5f88] font-medium text-white" : "border-[#13425f]/40 bg-white hover:border-[#0b5f88]"}`}
              >
                <input
                  type="checkbox"
                  checked={channels.includes(ch)}
                  onChange={() => toggleChannel(ch)}
                  className="sr-only"                            // visually hidden — label provides the hit area
                />
                {ch}
              </label>
            ))}
          </div>
        </fieldset>

        {/* Message (optional) */}
        <div className="flex flex-col gap-1">
          <label htmlFor="message" className="text-sm font-medium text-[#13222e]">
            What goes wrong most often? <span className="quiet font-normal">(optional)</span>
          </label>
          <textarea
            id="message"
            name="message"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="For example: the same weekend was sold on Airbnb and on Booking.com"
            className="rounded-lg border border-[#13425f]/40 bg-white px-3 py-2.5 text-sm text-[#13222e]
                       placeholder:text-[#5a6b7d] focus:outline-none focus:ring-2 focus:ring-[#0b5f88]/30
                       focus:border-[#0b5f88] transition-all duration-150 resize-none"
          />
        </div>

        {/* Error feedback */}
        {error && (
          <div role="alert" className="text-sm text-red-800 bg-red-50 border border-red-300 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        {/* Submit button */}
        <button
          type="submit"
          disabled={loading || !email}
          className="w-full py-3 rounded-full bg-[#00e5a0] hover:bg-[#5ff0c0] text-[#0f172a] font-semibold cursor-pointer
                     text-base transition-colors duration-150 disabled:bg-[#aebcc7] disabled:text-[#33465b]
                     disabled:cursor-not-allowed"
        >
          {loading ? "Sending…" : "Send"}
        </button>

        {/* Privacy / license note */}
        <p className="text-center text-xs quiet">
          The code is on{" "}
          <a href="https://github.com/deepan-mehta-analytics/stayops" target="_blank" rel="noopener noreferrer"
             className="underline hover:no-underline">GitHub</a>
        </p>

      </form>
    </div>
  );
}
