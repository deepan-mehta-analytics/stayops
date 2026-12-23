-- Register of solved conflicts: what was done, how and why.
CREATE TABLE "conflict_register" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "flag_id" uuid NOT NULL REFERENCES "reconciliation_flags"("id"),
  "event" varchar(20) NOT NULL,
  "conflict" text NOT NULL,
  "how" text NOT NULL,
  "why" text NOT NULL,
  "checked_through" varchar(60),
  "suggested_by" varchar(10) NOT NULL,
  "followed" boolean NOT NULL,
  "ai_confidence" integer,
  "cancelled_booking_id" uuid REFERENCES "bookings"("id"),
  "paused_flag_ids" text[] DEFAULT '{}'::text[] NOT NULL,
  "person_id" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint
-- No direct access from outside: only the app reads and writes it.
ALTER TABLE "conflict_register" ENABLE ROW LEVEL SECURITY;
