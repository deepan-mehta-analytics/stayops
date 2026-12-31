# 🏠 StayOps

## ⚡ Quick Summary

Short/mid-term rental operators manage bookings across Airbnb, Booking.com, and direct channels — reconciled manually in spreadsheets. **StayOps** replaces that workflow with a unified AI-assisted operations console, live on Vercel.

### What it does

- 📥 **Multi-channel ingestion** — CSV upload and Google Sheets import. A CSV file is checked row by row before anything is saved; all rows deduplicated via SHA-256 `source_row_hash` so re-importing is always idempotent
- ⚙️ **Rule-based reconciliation engine** — detects four conflict types: duplicate bookings, double-bookings, pricing anomalies (>25% deviation from base rate), and upsell gap nights; writes structured flags with plain-English reasons
- 📊 **Live KPI dashboard** — occupancy %, ADR, gross revenue, and upcoming turnovers computed from real Postgres rows via `force-dynamic` server components
- 🗂️ **SQL reports page** — revenue by channel and property, ADR breakdown, and booking share %
- 👀 **Demo without an account** — visitors open the whole console with one click; the server refuses every change, and the demo data is rebuilt every Monday so it stays current
- 🤖 **AI reconciliation agent** — Claude tool-calling reads flagged conflicts, streams its reasoning live, and suggests what to do with a 0–100 confidence score. A person asks the guest and decides; the AI then cancels the booking as a simulation, and a register keeps how and why
- ⏰ **Vercel Cron automation** — nightly turnover task generation, weekly ops report with optional Slack delivery, and a weekly refresh of the demo data
- 🌐 **Public landing page** — shows the product with an example calendar and four drawn conflict types, PostHog funnel tracking, and a contact form with UTM attribution into the `leads` table

### Latest release and what's next

| Phase | Version | Features |
|---|---|---|
| **Phase 4 — Portfolio Polish** | `v4.0.0` → `v4.0.1` | Auth hardening ✅ · README screenshots ✅ · Next.js security patch ✅ |
| **Phase 4.1 — Demo and browser tests** | `v4.1.0` | Demo without an account ✅ · Conflict register ✅ · File check before adding ✅ · Browser tests in CI ✅ |
| **Next — Guest messages** | `v4.2.0` | AI drafts a message for each booking (welcome, check-in, free nights), a person sends it · Short demo video |
| **Later — Several operators** | `v5.0.0` | One account per operator, each seeing only their own data |

Built end-to-end with **Claude Code as the primary coding agent**. The reconciliation engine and AI agent layer are powered by Anthropic's Claude SDK with tool-calling. Every commit traces to a Claude Code session — demonstrating the AI-assisted internal tooling pattern central to modern rental-tech operator and data engineering roles.

### Multi-channel booking reconciliation engine + AI operations console, built end-to-end with Claude Code on Next.js 16 + Vercel

---

## 🏷️ Project Badges

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Drizzle](https://img.shields.io/badge/Drizzle_ORM-SQL--first-C5F74F?style=for-the-badge)](https://orm.drizzle.team/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Anthropic](https://img.shields.io/badge/Anthropic-Claude_SDK-blueviolet?style=for-the-badge)](https://www.anthropic.com/)
[![Vercel](https://img.shields.io/badge/Vercel-Live-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://stayops-five.vercel.app)
[![CI](https://img.shields.io/badge/CI-GitHub_Actions_✅-2088FF?style=for-the-badge&logo=github-actions&logoColor=white)](https://github.com/deepan-mehta-analytics/stayops/actions)
[![Status](https://img.shields.io/badge/Status-v4.1.0_Released-success?style=for-the-badge)](https://github.com/deepan-mehta-analytics/stayops/releases/latest)

---

## 📌 Project Overview

This project implements a **full-stack AI-assisted operations console for multi-property short/mid-term rental operators**, built on Next.js 16 + Supabase with an Anthropic SDK agent layer.

It models the real-world operator workflow of importing bookings from Airbnb, Booking.com, and direct channels into a unified Postgres database, then running automated conflict detection before any human has to review a spreadsheet.

**Implemented (Phase 0 + Phase 1 — v1.2.0):**

- **Multi-channel ingestion** — CSV upload and Google Sheets API import route handlers; all rows deduplicated via SHA-256 `source_row_hash` so re-importing is always idempotent
- **Rule-based reconciliation engine** — detects four conflict types (duplicate bookings, double-bookings, pricing anomalies, upsell gaps) and writes structured `reconciliation_flags` with plain-English reasons
- **KPI dashboard** — occupancy %, average daily rate (ADR), gross revenue, and upcoming turnovers computed from live Postgres rows via server components
- **SQL reports page** — revenue by channel and property, ADR breakdown, booking share %
- **Drizzle schema** — 8 tables today, typed, SQL-first ORM schema covering the full operational data model (properties, channels, bookings, reconciliation flags, conflict register, turnover tasks, leads, reports)
- **Synthetic demo dataset** — seed script plants exactly 8 conflict events (2 per type) against a realistic backdrop of ~70 clean bookings, with dates computed relative to today so the demo always has live upcoming turnovers

**Implemented (Phase 2 — v2.0.0):**

- **AI reconciliation agent** — Claude tool-calling reads flagged rows, fetches booking and property context via tools, streams reasoning token-by-token, and proposes a resolution with a 0–100 confidence score
- **Rating the AI** — 👍/👎 on a real AI answer is stored as a label for later evaluation
- **Automated ops reports** — Vercel Cron triggers nightly turnover task generation and weekly summaries, optionally delivered to Slack

**Implemented (Phase 3 — v3.0.0):**

- **Direct-booking growth surface** — public landing page with PostHog funnel tracking (pageview → enquiry → lead capture → `leads` table with full UTM attribution) and a contact form

**Implemented (Phase 4 — v4.0.0):**

- **Multi-user authentication** ✅ — Supabase Auth (email/password); `/login` page with inline forgot-password toggle, PKCE reset-password flow; `proxy.ts` middleware guards all `/dashboard`, `/bookings`, `/reconciliation`, `/reports` routes; sign-out button in the ops console nav
- **README screenshots** ✅ — five pages captured at 1280×800

**Implemented (Phase 4.1 — v4.1.0):**

- **Demo without an account** — a cookie that only allows looking; every route that writes answers 403. No shared password and no database user behind it
- **Weekly demo refresh** — a Monday cron job rebuilds the demo bookings in one transaction. It keeps contact requests and reports, and stops if it finds a home or a booking that is not demo data
- **Ask, decide, cancel** — the AI suggests and writes nothing by itself; a person asks the guest (a message is ready to copy), decides, and lets the AI cancel the booking as a simulation inside StayOps. Nothing is sent to a booking site
- **Conflict register** — every decision is recorded with how, why, how the guest was asked, and who suggested it. Lines are never changed; undoing adds a new line. Demo visitors can try all of it: their decisions stay in their own browser tab
- **Booking list** — search, filter, sort, nights booked twice marked, save as CSV
- **File check before adding** — each row is ready, booked twice, already here or wrong, and nothing is saved until you press Add
- **Stay calendar** — the next 14 nights for each home; nights booked twice are framed
- **Browser tests** — Playwright runs on computer and phone sizes against a throwaway in-memory Postgres, so CI needs no secrets

**Planned:**

- **Recorded AI answers for the demo** — the replay is built. For now the demo shows a prepared suggestion that follows fixed rules, and says that no AI was asked
- **Guest messages (`v4.2.0`)** — the AI drafts a message for each booking, and a person decides whether to send it
- **Several operators (`v5.0.0`)** — one account per operator, with data kept apart by Row-Level Security

---

## ⚙️ Tech Stack

| Layer | Tool | Purpose |
|---|---|---|
| ⚡ **Framework** | ![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=nextdotjs&logoColor=white) ![React](https://img.shields.io/badge/React-19.2-61DAFB?style=flat-square&logo=react&logoColor=black) | Pages and API routes in one app (App Router) |
| 🔷 **Language** | ![TypeScript](https://img.shields.io/badge/TypeScript-5_strict-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-24_in_CI-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white) | One language for pages, server and scripts |
| ☁️ **Hosting** | ![Vercel](https://img.shields.io/badge/Vercel-live_from_main-000000?style=flat-square&logo=vercel&logoColor=white) | Every push to `main` goes live |
| 🗄️ **Database** | ![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?style=flat-square&logo=supabase&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Row--Level_Security-4169E1?style=flat-square&logo=postgresql&logoColor=white) | 8 tables, all with Row-Level Security |
| 💧 **Database access** | ![Drizzle](https://img.shields.io/badge/Drizzle_ORM-0.45-C5F74F?style=flat-square&logo=drizzle&logoColor=black) | Typed queries that stay close to SQL, and a migration for every change |
| 🔐 **Sign-in** | ![Supabase Auth](https://img.shields.io/badge/Supabase_Auth-email_+_password-3FCF8E?style=flat-square&logo=supabase&logoColor=white) | Protects the console; the demo uses a cookie that only allows looking |
| 🤖 **AI agent** | ![Claude](https://img.shields.io/badge/Claude-claude--opus--4--8-D97757?style=flat-square&logo=claude&logoColor=white) ![Anthropic SDK](https://img.shields.io/badge/Anthropic_SDK-tool_calling-191919?style=flat-square&logo=anthropic&logoColor=white) | Reads a conflict through tools, streams its reasoning and suggests what to do |
| ✅ **Input checks** | ![Zod](https://img.shields.io/badge/Zod-4-408AFF?style=flat-square&logo=zod&logoColor=white) | Contact form, AI analysis and every decision about a conflict |
| 📥 **Booking import** | ![CSV](https://img.shields.io/badge/CSV-Papa_Parse-E8590C?style=flat-square) ![Google Sheets](https://img.shields.io/badge/Google_Sheets-API-34A853?style=flat-square&logo=googlesheets&logoColor=white) | Files are checked row by row; the same booking is never added twice |
| 🎨 **Interface** | ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white) ![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-components-7C3AED?style=flat-square&logo=shadcnui&logoColor=white) ![Lucide](https://img.shields.io/badge/Lucide-icons-F56565?style=flat-square&logo=lucide&logoColor=white) | Pages for computer and phone; the Poppins and Geist fonts are hosted with the app |
| ⏰ **Scheduled jobs** | ![Vercel Cron](https://img.shields.io/badge/Vercel_Cron-4_jobs-F5A623?style=flat-square&logo=vercel&logoColor=black) | Nightly cleaning jobs, weekly report, weekly demo refresh, daily database ping |
| 🔔 **Report delivery** | ![Slack](https://img.shields.io/badge/Slack-webhook_(optional)-4A154B?style=flat-square) | Sends the weekly report to a channel |
| 📊 **Visitor statistics** | ![PostHog](https://img.shields.io/badge/PostHog-landing_page-F54E00?style=flat-square&logo=posthog&logoColor=white) | Shows how many visitors reach and send the contact form |
| 🧪 **Tests** | ![Vitest](https://img.shields.io/badge/Vitest-116_unit_tests-6E9F18?style=flat-square&logo=vitest&logoColor=white) ![Playwright](https://img.shields.io/badge/Playwright-11_browser_tests-2EAD33?style=flat-square) ![PGlite](https://img.shields.io/badge/PGlite-in--memory_Postgres-336791?style=flat-square&logo=postgresql&logoColor=white) | Computer and phone sizes, against a throwaway database without secrets |
| ⚙️ **CI** | ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-ubuntu--26.04-2088FF?style=flat-square&logo=githubactions&logoColor=white) ![ESLint](https://img.shields.io/badge/ESLint-9-4B32C3?style=flat-square&logo=eslint&logoColor=white) | Lint, type check, unit tests, browser tests and runner-pin guard on every push to `main` |
| 🌱 **Example data** | ![tsx](https://img.shields.io/badge/tsx-seed_script-2E7D32?style=flat-square) | Made-up homes and bookings, with dates around today |

---

## 🎯 Business Problem

Independent operators running 3–20 short/mid-term rental properties have no unified inbox. Bookings arrive from Airbnb, Booking.com, and direct enquiries simultaneously — and reconciliation happens manually in a spreadsheet at the end of the week.

**The daily pain:**

- 📅 **Double-bookings** — Airbnb and Booking.com calendars are synced by hand; a lag of minutes is enough to sell the same night twice
- 💸 **Pricing anomalies** — a nightly rate entered on one channel quietly diverges from the base rate on another; nobody notices until the guest checks out
- 🌙 **Gap nights** — 1–2 unsold nights between consecutive stays sit empty when a targeted early check-in offer or upsell message could fill them
- 📊 **No single view** — revenue, occupancy, and turnover schedules are scattered across three apps and a spreadsheet; there is no "Sunday morning dashboard"

Operators spend Sunday evenings firefighting instead of growing their portfolio.

> **How do you give a solo or small-team rental operator the kind of automated conflict detection and ops intelligence that only enterprise property management systems have — without the $500/month PMS subscription?**

---

## 🏗️ Architecture

### System Flow

```
[Airbnb CSV]  [Booking.com CSV]  [Google Sheets]  [Direct CSV]
       │               │               │               │
       └───────────────┴───────────────┴───────────────┘
                               │
                    ┌──────────▼──────────┐
                    │  Route Handlers     │  ← Next.js App Router
                    │  + Sheets API       │    /api/import/csv
                    │  SHA-256 dedup      │    /api/import/sheets
                    └──────────┬──────────┘
                               │
                    ┌──────────▼──────────────────────────┐
                    │       Supabase Postgres              │
                    │  (Drizzle schema — 8 tables)         │
                    │  properties · channels · bookings    │
                    │  reconciliation_flags · turnover_tasks│
                    │  conflict_register · leads · reports │
                    └──┬────────┬────────┬────────┬───────┘
                       │        │        │        │
              ┌────────▼──┐ ┌───▼────┐ ┌─▼────┐ ┌▼──────────┐
              │Reconcil-  │ │ KPI    │ │Vercel│ │ Public    │
              │iation     │ │Dash-   │ │Cron  │ │ Landing   │
              │Engine     │ │board   │ │jobs  │ │ Page ✅   │
              │rule pass  │ │shadcn  │ │      │ │ + Banner  │
              └────┬──────┘ └───┬────┘ └──┬───┘ └─────┬─────┘
                   │            │         │             │
              ┌────▼──────┐     │    ┌────▼──────┐ ┌───▼──────┐
              │AI Agent   │     │    │Weekly     │ │ leads    │
              │Claude     │     │    │report     │ │ table    │
              │tool-call  │     │    │→ Slack    │ │+ PostHog │
              └───────────┘     │    └───────────┘ └──────────┘
                                │
                         ┌──────▼──────────┐
                         │   Ops Console   │
                         │ /dashboard      │
                         │ /reconciliation │
                         │ /bookings       │
                         │ /reports        │
                         └─────────────────┘
```

### Component Graph

```mermaid
flowchart TB
    subgraph Sources["📥 Data Sources"]
        A["Airbnb CSV"]
        B["Booking.com CSV"]
        C["Google Sheets"]
        D["Direct CSV"]
    end

    subgraph Ingest["🔄 Ingestion — Route Handlers"]
        E["SHA-256 Dedup\nsource_row_hash"]
    end

    subgraph DB["🗄️ Supabase Postgres — Drizzle ORM"]
        G[("properties · channels\nbookings")]
        J[("reconciliation_flags")]
        CR[("conflict_register")]
        K[("turnover_tasks")]
        LR[("leads · reports")]
    end

    subgraph Engine["⚙️ Operations Layer"]
        N["Rule-Based\nReconciliation\nPhase 1"]
        O["AI Agent\nClaude tool-calling\nPhase 2"]
        P["Vercel Cron\nnightly + weekly\nPhase 2"]
    end

    subgraph UI["📊 Next.js 16 — App Router"]
        Q["KPI Dashboard\noccupancy · ADR · revenue"]
        R["Reconciliation\nFlags View"]
        S["Public Landing Page\nBanner · PostHog · Lead Capture ✅"]
    end

    Sources --> E --> G
    G --> N --> J
    J --> O --> J
    R --> CR
    G --> P --> LR
    P --> K
    G --> Q
    J --> R
    S --> LR
```

### Component Reference

| Component | Layer | Status |
|---|---|---|
| `app/` — App Router pages and layouts | Frontend | ✅ Done |
| `db/schema.ts` — 8-table Drizzle schema | Data model | ✅ Done |
| `db/index.ts` — lazy `createDb()` factory | DB client | ✅ Done |
| `scripts/seed.ts` — idempotent demo data | Dev tooling | ✅ Done |
| `/api/import/csv` — CSV booking ingestion | Ingestion | ✅ Done |
| `/api/import/sheets` — Google Sheets import | Ingestion | ✅ Done |
| Reconciliation engine — 4 rule types | Operations | ✅ Done |
| `/dashboard` — KPI dashboard (occupancy · ADR · revenue) | Frontend | ✅ Done |
| `/reconciliation` — flags view with badge types | Frontend | ✅ Done |
| `/reports` — SQL revenue + ADR breakdown | Frontend | ✅ Done |
| AI reconciliation agent (Claude tool-calling) | AI layer | ✅ Done |
| Vercel Cron — nightly cleaning jobs + weekly report | Automation | ✅ Done |
| Weekly report → Slack webhook | Automation | ✅ Done |
| Public landing page + PostHog funnel | Growth | ✅ Done |
| Lead capture → `leads` table + UTM attribution | Growth | ✅ Done |
| Admin authentication + protected ops console | Security | ✅ Done |
| Demo without an account + weekly data refresh | Access | ✅ Done |
| Solve a conflict step by step + register with undo | Operations | ✅ Done |
| Recorded AI answers for the demo | AI layer | 🔜 Planned (prepared suggestions until then) |
| Playwright browser tests | Testing | ✅ Done |

### Built With AI (Claude Code)

This project is developed with **Claude Code as the primary coding agent** — every feature, schema decision, and architectural pattern is designed and implemented in AI-assisted sessions. The commit history traces directly to Claude Code sessions. This is an intentional design choice that demonstrates the "build internal tools with AI coding agents" capability the project is built to showcase.

---

## 📁 Repository Structure

```
stayops/
│
├── proxy.ts                      ← Edge proxy — session refresh + route guard (renamed from middleware.ts per Next.js 16)
│
├── app/                          ← Next.js 16 App Router root
│   ├── layout.tsx                ← Bare HTML shell — fonts + globals only
│   ├── globals.css               ← Tailwind base + page styles
│   ├── (auth)/                   ← Route group — login + password reset (no menu)
│   │   ├── layout.tsx            ← Auth layout
│   │   ├── login/page.tsx        ← Login page + View demo
│   │   └── reset-password/page.tsx ← Password reset — exchanges PKCE code, new password form
│   ├── (marketing)/              ← Route group — landing page (PostHog)
│   │   ├── layout.tsx            ← Marketing layout + page metadata
│   │   └── page.tsx              ← Landing page
│   ├── (app)/                    ← Route group — ops console
│   │   ├── layout.tsx            ← App layout — menu + demo notice
│   │   ├── dashboard/page.tsx    ← KPI dashboard — occupancy · ADR · revenue · conflicts
│   │   ├── bookings/
│   │   │   ├── page.tsx          ← Bookings — list and Add bookings
│   │   │   ├── import-form.tsx   ← CSV and Google Sheets import form
│   │   │   └── import-check.tsx  ← What will happen to each row
│   │   ├── reconciliation/page.tsx ← Conflicts, AI help and the register
│   │   └── reports/page.tsx      ← Revenue for each home and booking site
│   └── api/
│       ├── ai/
│       │   ├── analyze/route.ts  ← POST: stream the AI analysis for a flag (demo: recorded or prepared answer)
│       │   ├── resolve/route.ts  ← POST: solve a conflict and record it · DELETE: undo
│       │   └── feedback/route.ts ← POST: record 👍/👎 without resolving
│       ├── import/
│       │   ├── csv/route.ts      ← POST: import bookings from a CSV file (sign-in required)
│       │   └── sheets/route.ts   ← POST: import bookings from Google Sheets (sign-in required)
│       ├── demo/                 ← Open and leave the demo
│       ├── leads/route.ts        ← POST: public lead form (honeypot + Zod validation)
│       └── cron/                 ← Called by Vercel Cron via GET (CRON_SECRET guarded)
│           ├── weekly-report/route.ts     ← Generate + deliver weekly report
│           ├── refresh-demo/route.ts      ← Rebuild the demo bookings (Mondays)
│           ├── generate-turnovers/route.ts ← Idempotent nightly turnover creation
│           └── keepalive/route.ts         ← Daily query so the free-tier database isn't paused
│
├── components/
│   ├── nav.tsx                   ← Ops console nav — Dashboard/Bookings/Conflicts/Reports + sign-out
│   ├── theme-provider.tsx        ← next-themes wrapper, not used at the moment
│   ├── conflict-slide-over.tsx   ← AI help card: suggestion, decision, result
│   ├── conflict-decision.tsx     ← Ask the guest, decide, cancel (simulation)
│   ├── company-notice.tsx        ← Notice about names of other companies
│   ├── reconciliation-client.tsx ← Client boundary: row selection + slide-over wiring
│   ├── console/                  ← Number cards, stay calendar, booking list and bars, conflict register, hover card
│   ├── demo/                     ← View demo button + demo notice
│   ├── auth/                     ← Auth components (Phase 4)
│   │   ├── auth-styles.ts        ← Shared classes for the sign-in pages
│   │   ├── login-form.tsx        ← Sign-in + inline forgot-password toggle (3 modes)
│   │   ├── reset-password-form.tsx ← PKCE code exchange + new password form
│   │   └── sign-out-button.tsx   ← Ghost icon button — calls signOut(), redirects to /
│   ├── marketing/                ← Landing page components (Phase 3)
│   │   ├── marketing-nav.tsx     ← Menu
│   │   ├── property-banner.tsx   ← Photos (AI-generated)
│   │   ├── conflict-examples.tsx ← Four conflict types, drawn
│   │   ├── example-stays.ts      ← Made-up bookings for the example calendar
│   │   ├── how-it-works.tsx      ← Three steps
│   │   ├── lead-form.tsx         ← Lead capture form with PostHog funnel events
│   │   └── posthog-provider.tsx  ← PHProvider wrapper (init via instrumentation-client.ts)
│   └── ui/
│       └── button.tsx            ← shadcn Button primitive
│
├── db/
│   ├── schema.ts                 ← Drizzle schema — all 8 tables
│   ├── index.ts                  ← Lazy createDb() factory (dotenv-safe)
│   └── migrations/               ← SQL for every change of the tables
│
├── scripts/
│   ├── seed.ts                   ← Clears ALL tables, then builds the demo data (~86 bookings)
│   ├── record-demo-analyses.ts   ← Records real AI answers for the demo (costs less than $0.25)
│   ├── reset-flags.ts            ← Clears the conflicts and their register, so the engine finds them again
│   └── verify-reconciliation.ts  ← Runs the engine once and prints the counts
│
├── lib/
│   ├── auth/                     ← requireUser() / requireWriter() sign-in checks for API routes, isCronCall() for cron routes + Vitest
│   ├── demo/                     ← Demo pass, demo data, recorded answers, and a visitor's own register + Vitest
│   ├── booking-list.ts           ← Search, filters, sorting and CSV of the booking list + Vitest
│   ├── stay-calendar.ts          ← Layout of stays in the calendar + Vitest
│   ├── turnovers.ts              ← Cleaning jobs from upcoming check-outs
│   ├── reconciliation.ts         ← Pure classifyBookings() engine + runReconciliation() orchestrator
│   ├── reconciliation.test.ts    ← Vitest — 8 fixtures for classifyBookings()
│   ├── ai-agent.ts               ← Claude tool-calling agent: tools, system prompt, streamAnalysis()
│   ├── conflict-plan.ts          ← Choices, suggestion and guest message for each conflict (+ tests)
│   ├── conflict-register.ts      ← Solve or undo in one transaction, and record it (+ tests)
│   ├── import-rows.ts            ← Rules for a file of bookings, shared by form and server (+ tests)
│   ├── ai-agent.test.ts          ← Vitest — agent tools and prompt
│   ├── weekly-report.ts          ← getCurrentIsoWeek(), formatWeeklyReport(), buildWeeklyReport()
│   ├── weekly-report.test.ts     ← Vitest — 7 fixtures for ISO week + report formatting
│   ├── dashboard-queries.ts      ← Server-side query functions (KPI metrics, conflict count) + Vitest
│   ├── import-pipeline.ts        ← Saves imported rows without duplicates, then runs the engine + Vitest
│   ├── leads-api.test.ts         ← Vitest — 4 fixtures for POST /api/leads (honeypot, validation, insert)
│   ├── utils.ts                  ← cn() utility (clsx + tailwind-merge)
│   └── supabase/
│       ├── server.ts             ← createServerClient() wrapper — async cookie store, Server Components
│       └── browser.ts            ← createBrowserClient() wrapper — Client Components + event handlers
│
├── e2e/                          ← Playwright tests + throwaway in-memory database
├── playwright.config.ts          ← Browser tests: computer and phone sizes
│
├── public/                       ← Static assets
│   ├── banner-properties.png     ← AI-generated STR triptych (Gemini — beach/mountain/city)
│   └── screenshots/              ← Screenshots (1280×800, demo data)
│       ├── landing-hero.png      ← Landing page above-the-fold
│       ├── dashboard.png         ← KPI dashboard (used in README)
│       ├── reconciliation.png    ← Booking conflicts + AI help (used in README)
│       ├── bookings.png          ← Bookings list
│       └── reports.png           ← Revenue reports
│
├── instrumentation-client.ts     ← PostHog init (client-side, marketing pages only)
│
├── .github/
│   └── workflows/
│       ├── ci.yml                ← GitHub Actions: lint, typecheck, unit tests and browser tests on every push (Node 24)
│       └── supabase-keep-alive.yaml ← Scheduled ping every 4 hours so the free-tier Supabase project isn't paused
│
├── .env.local.example            ← All required env vars documented with comments
├── vercel.json                   ← Cron schedules: weekly-report (Mon 08:00 UTC) + turnovers (daily midnight) + keepalive (daily noon) + refresh-demo (Mon 10:00 UTC, after the weekly report)
├── drizzle.config.ts             ← Drizzle Kit config pointing to Supabase
├── next.config.ts                ← Next.js 16 configuration
├── components.json               ← shadcn/ui registry config
├── tsconfig.json                 ← TypeScript strict mode
├── vitest.config.ts              ← Unit test settings
├── eslint.config.mjs             ← Lint rules
├── AGENTS.md                     ← Next.js note for AI coding agents
├── LICENSE                       ← All rights reserved
├── package.json                  ← npm scripts: dev · build · lint · seed · db:*
└── postcss.config.mjs            ← Tailwind CSS 4 PostCSS plugin
```

---

## ▶️ How to Run

### 📋 Prerequisites

- Node.js 20+ (project CI runs on Node 24)
- A [Supabase](https://supabase.com) project (free tier)
- `npm` or equivalent

### 🗂️ Option 1 — Local Development

#### 1. Clone the repository

```bash
git clone https://github.com/deepan-mehta-analytics/stayops.git
cd stayops
```

#### 2. Install dependencies

```bash
npm install
```

#### 3. Configure environment variables

```bash
cp .env.local.example .env.local
```

Open `.env.local` and fill in the required variables:

| Variable | Required for | Where to find it |
|---|---|---|
| `DATABASE_URL` | All DB operations | Supabase → Settings → Database → Connection string (Transaction pooler) |
| `NEXT_PUBLIC_SUPABASE_URL` | Client auth | Supabase → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client auth | Supabase → Settings → API → anon/public key |
| `ANTHROPIC_API_KEY` | Phase 2 (AI agent) | [console.anthropic.com](https://console.anthropic.com) → API Keys |
| `SLACK_WEBHOOK_URL` | Phase 2 (reports) | api.slack.com → Apps → Incoming Webhooks |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Phase 1 (Sheets) | GCP Console → IAM → Service Accounts → JSON key |
| `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` | Phase 3 (analytics) | us.posthog.com → Project Settings → Project API key |
| `NEXT_PUBLIC_POSTHOG_HOST` | Phase 3 (analytics) | `https://us.i.posthog.com` (or eu.i for EU accounts) |
| `CRON_SECRET` | Cron routes | Any long random value; also set it in Vercel. Without it every cron route refuses to run |

#### 4. Run database migrations

```bash
npm run db:migrate     # create the tables in Supabase
```

#### 5. Seed the demo dataset

> ⚠️ This clears every table first, contact requests and reports too. Never run it against a database with real data.

```bash
npm run seed
```

Expected output:

```
✅ Seed complete: 4 properties, 86 bookings, 72 flags, 7 turnovers
```

#### 6. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Choose **View demo** to look around without an account.

### ☁️ Option 2 — Live Demo (Vercel)

The app is deployed and publicly accessible at:

**[https://stayops-five.vercel.app](https://stayops-five.vercel.app)**

### 🔧 Available Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start Next.js 16 dev server with hot reload |
| `npm run build` | Production build |
| `npm run lint` | ESLint across all TypeScript files |
| `npx tsc --noEmit` | TypeScript typecheck (no output files) |
| `npm test` | Run Vitest unit suite (116 tests) |
| `npm run e2e` | Build the app and run the browser tests against a throwaway database |
| `npm run record:demo` | Record real AI answers for the demo (needs an Anthropic key, costs less than $0.25) |
| `npm run seed` | Delete everything in all tables, then build the demo data |
| `npm run reset:flags` | Clear the conflicts and their register; the engine finds the conflicts again on the next `/reconciliation` load |
| `npm run db:generate` | Generate SQL migration files from `db/schema.ts` |
| `npm run db:migrate` | Apply pending migrations to Supabase |
| `npm run db:studio` | Open Drizzle Studio — visual DB browser |

---

## 🧪 Tests

### Current Coverage

| Check | Tool | Runs on |
|---|---|---|
| Lint | ESLint (`eslint-config-next`) | Every push to `main` via CI |
| Type check | TypeScript `tsc --noEmit` | Every push to `main` via CI |
| Unit tests | Vitest — 17 test files, 116 tests | Every push to `main` via CI |
| Browser tests | Playwright — 11 tests (10 on a computer size, 1 on a phone size) | Every push to `main` via CI |

CI runs on Node 24 with four parallel jobs: Lint & Typecheck, Unit Tests, Browser Tests and Runner pin guard.

```bash
# Run locally
npm run lint
npx tsc --noEmit
npm test                   # vitest run — 116 unit tests
npx playwright install chromium   # once, before the browser tests
npm run e2e                # 11 browser tests
```

**Unit test coverage** — 116 tests across 17 files:

Phase 1 — `classifyBookings()` pure function, 8 fixtures:
- `double_book` detection for overlapping guests on the same property
- `duplicate` detection from two channels (different `sourceRowHash`)
- `orphan_night` for 1-night unsellable gaps (no `estimatedValue`)
- `gap` (opportunity) for 2-night gaps with dollar estimate
- 4-night boundary pin — no flag emitted (intentional vacancy threshold)
- Multi-property numeric sum guard (Drizzle returns `numeric` as JS strings)
- `price_mismatch` detection for >25% rate deviation
- Back-to-back clean bookings → zero flags

Phase 2 — `lib/ai-agent.ts`:
- Tool schema shape and required fields on `propose_resolution`
- `CHANNEL_PRIORITY` ordering (Airbnb first)
- System prompt structure and channel-priority interpolation

Phase 2 — `lib/weekly-report.ts`, 7 fixtures:
- `getCurrentIsoWeek()` format (`YYYY-Www`) and year-boundary correctness
- `formatWeeklyReport()` renders conflict count, revenue, top property, null-property fallback

Phase 3 — `lib/leads-api.test.ts`, 4 fixtures:
- Valid email → 201 + DB insert
- Honeypot filled → 200, no insert (silent bot reject)
- Invalid email → 400, no insert
- Optional fields (propertyCount, channelsUsed, message) passed through correctly

Bookings and conflicts:
- `lib/conflict-plan.test.ts` — which booking is suggested for cancelling, and why
- `lib/conflict-register.test.ts` — solving and undoing a conflict against an in-memory Postgres
- `lib/import-rows.test.ts`, `lib/import-pipeline.test.ts` — checking and saving rows of a file
- `lib/booking-list.test.ts`, `lib/stay-calendar.test.ts`, `lib/dashboard-queries.test.ts` — list, calendar and numbers

API security — `lib/auth/`:
- Signed out → 401 on every AI and import route; demo visitor → 403 on every route that writes
- A refused request never reaches the database or the AI model
- Every file under `app/api/` must contain a check, so a new unguarded route fails CI

Demo — `lib/demo/`:
- The demo pass allows looking and never writing
- The weekly refresh keeps contact requests and reports, and refuses a database with other homes
- Recorded answers are labelled as recorded, and a prepared suggestion says that no AI was asked

**Browser tests** — `e2e/full-flow.spec.ts`: visitor opens the demo, every page works and fits the screen, changes are refused, a conflict is solved and undone in the visitor's own tab, and the contact form sends its request (caught before it is saved).

---

## 📊 Results / Performance

### Screenshots (1280×800, demo data)

![StayOps landing page with an example calendar](public/screenshots/landing-hero.png)

![StayOps dashboard with nights sold, price per night, revenue and the stay calendar](public/screenshots/dashboard.png)

![StayOps booking conflicts page with the AI help panel](public/screenshots/reconciliation.png)

> Full app screenshots (all pages) available in [`public/screenshots/`](./public/screenshots/)

---

### Seed Data (Supabase + demo dataset)

The seed script produces the following dataset against the live Supabase instance:

| Metric | Value |
|---|---|
| Properties seeded | 4 (Lakeview Cottage, Downtown Studio, Beach House, Mountain Cabin) |
| Channels per property | 3 (airbnb, booking, direct) — 12 total |
| Conflict bookings planted | 16 rows across 8 conflict events |
| Clean bookings generated | ~70 (varies slightly by date; max 18/property) |
| Total bookings | ~86 |
| Conflict types covered | 4 / 4 (duplicate, double_book, gap, price_mismatch) |
| Instances per type | 2 (each detection branch exercised twice) |
| Date range | T−30 to T+60 relative to run date — turnovers always in the future |

**Planted conflict detail:**

| Type | Properties | Scenario |
|---|---|---|
| `duplicate` ×2 | Lakeview Cottage, Downtown Studio | Same guest + same exact dates imported from two channels with different `source_row_hash` |
| `double_book` ×2 | Beach House, Mountain Cabin | Two different guests, overlapping date ranges (3-night overlap; 2-night overlap) |
| `gap` ×2 | Downtown Studio (1-night), Lakeview Cottage (2-night) | Unsold nights between consecutive confirmed bookings |
| `price_mismatch` ×2 | Lakeview Cottage (+50%), Beach House (−45%) | Nightly rate deviating >25% from property base rate |

### Phase 1 — Reconciliation Engine Results

End-to-end results against the live Supabase seed dataset:

| Metric | Value |
|---|---|
| Planted conflict events detected | 8 / 8 (100%) |
| Conflict types covered | 4 / 4 (duplicate, double_book, gap, price_mismatch) |
| Orphan-night flags (1-night unsellable gaps) | ~64 (classified as `orphan_night`; shown as footnote, not conflict) |
| Revenue opportunity flags (2–3 night gaps) | 2 (classified as `gap`; shown with `$` estimate) |
| Total reconciliation flags written | ~72 |
| Engine implementation | Pure in-memory TypeScript — no SQL CTEs required at <1,000 rows |
| Latency | Sub-second on Supabase free tier |

The gap flag count is intentionally high: the seed's 1-day buffer between consecutive clean bookings is itself a gap, and the engine flags every unsold night between confirmed stays — matching real operator behaviour.

### Phase 2 — AI Agent

Phase 2 shipped (v2.0.0). The live agent answers signed-in users only, because each answer costs money; demo visitors see a prepared suggestion. Runtime benchmarks (resolution accuracy, reasoning trace quality, average tokens per flag) will be recorded as usage data accumulates.

---

## ⚠️ Known Limitations

- **Auth is single-tenant** — Supabase Auth (email/password) is implemented and middleware-protected; all ops console pages and the AI and import API routes require sign-in. Self-signup, per-user Row-Level Security data isolation, and multi-tenant user management are post-MVP scope
- **The demo shares the app's database** — demo visitors see what is in it, so no real guest data may be imported while the demo is open. The import form says so too
- **No direct channel APIs in this build** — Airbnb has no public API and Booking.com connectivity needs partner access. CSV and Google Sheets import is the realistic operator workflow, matching how operators actually export their booking data. Production option: live booking sync through Booking.com's Connectivity Partner programme or a channel-manager API
- **Cancelling is a simulation** — StayOps changes its own list. The operator still cancels on the booking site. Production option: the same button calls a channel-manager API
- **Gap flag classification** — 1-night "orphan" windows between stays are detected but shown only as a footnote count (typically unsellable under a 2-night minimum). 2–3 night gaps are shown as revenue Opportunities with a `$` estimate. 4+ night gaps are treated as intentional vacancy and not flagged.

---

## 🔜 Roadmap

### Mermaid — Phased Build Plan

```mermaid
timeline
    title StayOps — Phased Build Plan
    section Phase 0 · Scaffold
        v0.1.0 : Next.js 16 scaffold on Vercel ✅
               : Drizzle schema — 7 tables at ship ✅
               : Seed script — 4 conflict types ✅
               : GitHub Actions CI green ✅
        v0.2.0 : Supabase Postgres connected
               : Seed running against live DB
    section Phase 1 · Reconciliation MVP
        v1.0.0 : CSV + Google Sheets import ✅
               : Rule-based reconciliation engine ✅
               : KPI dashboard — occupancy · ADR · revenue ✅
               : SQL reports page ✅
        v1.1.0 : shadcn components ✅
               : Light / dark mode toggle ✅
               : 14 GitHub repo topics ✅
        v1.2.0 : Conflicts vs Opportunities UI split ✅
               : Dollar-value opportunity estimates ✅
               : Vitest unit-test suite (8 tests at ship; 116 today) ✅
    section Phase 2 · AI Agent Layer
        v2.0.0 : Claude tool-calling reconciliation agent ✅
               : Weekly ops report → Slack ✅
               : Turnover auto-generation via Cron ✅
    section Phase 3 · Growth Surface
        v3.0.0 : Direct-booking landing page ✅
               : PostHog funnel analytics ✅
               : Lead capture + UTM attribution ✅
    section Phase 4 · Portfolio Polish
        v4.0.0 : Multi-user authentication ✅
               : 5-page screenshot suite (1280×800) ✅
               : RLS on all 7 Postgres tables at ship ✅
        v4.0.1 : Next.js 16.4.3 security patch ✅
        v4.1.0 : Demo without an account ✅
               : Conflict register with undo ✅
               : Browser tests in CI ✅
    section Next
        v4.2.0 : AI drafts guest messages
        v5.0.0 : One account per operator, separate data
```

### Version Checklist

| Version | Milestone | Status |
|---|---|---|
| `v0.1.0` | Phase 0 scaffold — Next.js + Vercel live, schema, seed script, CI | ✅ [Released](https://github.com/deepan-mehta-analytics/stayops/releases/tag/v0.1.0) |
| `v0.2.0` | Phase 0 complete — Supabase connected, seed running, demo data live | ✅ Done |
| `v1.0.0` | **MVP** — CSV/Sheets import + reconciliation engine + KPI dashboard | ✅ [Released 2026-05-30](https://github.com/deepan-mehta-analytics/stayops/releases/tag/v1.0.0) |
| `v1.1.0` | shadcn components + light/dark mode + 14 repo topics | ✅ [Released 2026-05-30](https://github.com/deepan-mehta-analytics/stayops/releases/tag/v1.1.0) |
| `v1.2.0` | Conflicts/Opportunities UI split + dollar estimates + Vitest suite (8 tests at ship, CI) | ✅ [Released 2026-05-30](https://github.com/deepan-mehta-analytics/stayops/releases/tag/v1.2.0) |
| `v2.0.0` | AI agent layer — Claude tool-calling + Slack reports + turnover cron | ✅ [Released 2026-05-31](https://github.com/deepan-mehta-analytics/stayops/releases/tag/v2.0.0) |
| `v3.0.0` | Growth surface — landing page + PostHog funnel + lead capture | ✅ [Released 2026-05-31](https://github.com/deepan-mehta-analytics/stayops/releases/tag/v3.0.0) |
| `v4.0.0` | Portfolio polish — auth, 5 screenshots, RLS | ✅ [Released 2026-06-02](https://github.com/deepan-mehta-analytics/stayops/releases/tag/v4.0.0) |
| `v4.0.1` | Security patch — Next.js 16.4.3 (critical RCE advisories), transitive dependency fixes | ✅ [Released 2026-10-25](https://github.com/deepan-mehta-analytics/stayops/releases/tag/v4.0.1) |
| `v4.1.0` | Demo without an account, conflict register, file check, browser tests | ✅ [Released 2026-12-31](https://github.com/deepan-mehta-analytics/stayops/releases/tag/v4.1.0) |
| `v4.2.0` | AI drafts guest messages, a person sends them | 🔜 Planned |
| `v5.0.0` | One account per operator, data kept apart by Row-Level Security | 🔜 Planned |

---

## 📂 Dataset

StayOps uses a **synthetically generated demo dataset** — there is no external public dataset. The seed script (`scripts/seed.ts`) generates all data programmatically at runtime against a live Supabase instance.

**Design principles:**

- All dates are computed relative to the run date (`today + N` days), so the demo always shows current upcoming turnovers regardless of when it is run
- Clean bookings fill in around conflict windows automatically using an occupation-tracker; no two bookings on the same property ever overlap except the deliberately planted `double_book` events
- Guest names are drawn from a 20-name pool, cycled deterministically, so the dataset looks realistic without requiring any PII
- The seed is idempotent: running it twice truncates all tables before repopulating, so the dataset is always in a known state

**Properties and base rates:**

| Property | Location | Base Rate | Capacity |
|---|---|---|---|
| Lakeview Cottage | 42 Lake Rd, Tahoe, CA | $150/night | 4 guests |
| Downtown Studio | 8 Main St, Nashville, TN | $95/night | 2 guests |
| Beach House | 15 Ocean Dr, Miami, FL | $280/night | 8 guests |
| Mountain Cabin | 301 Pine Ln, Asheville, NC | $185/night | 6 guests |

---

## 👤 Author

**Deepan Mehta**

- Data Analytics → Data Engineering → AI/ML Engineering
- Focused on building end-to-end data and ML systems combining analytics, automation, and AI agent workflows
- Experience in ETL pipelines, predictive modelling, analytical databases, and AI-assisted tool development

🔗 GitHub: [deepan-mehta-analytics](https://github.com/deepan-mehta-analytics)
🌐 Live: [stayops-five.vercel.app](https://stayops-five.vercel.app)

---

## 📄 License

**All rights reserved.** © 2026 Deepan Mehta. The code is published for viewing only; no licence is granted to use, copy, modify or distribute it without written permission — see [LICENSE](LICENSE). Versions up to and including `2a4d449` (release `v4.0.1`) were released under the MIT License, and copies of those versions stay under it.

Airbnb, Booking.com, MakeMyTrip, Google Sheets, Slack, Claude and other names belong to their owners. StayOps is an independent project; these companies did not make, sponsor or approve it.
