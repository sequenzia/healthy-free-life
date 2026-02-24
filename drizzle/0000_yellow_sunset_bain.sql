CREATE TYPE "public"."eating_plan" AS ENUM('3_2_1', '4_2_2', '3_3');--> statement-breakpoint
CREATE TYPE "public"."invitation_status" AS ENUM('pending', 'accepted', 'expired');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('user', 'admin');--> statement-breakpoint
CREATE TYPE "public"."user_status" AS ENUM('invited', 'active', 'inactive');--> statement-breakpoint
CREATE TABLE "body_measurements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"week_of" date NOT NULL,
	"weight" numeric(5, 1),
	"bust" numeric(5, 1),
	"waist" numeric(5, 1),
	"hips" numeric(5, 1),
	"chest" numeric(5, 1),
	"upper_arm_left" numeric(5, 1),
	"upper_arm_right" numeric(5, 1),
	"thigh_left" numeric(5, 1),
	"thigh_right" numeric(5, 1),
	"total_inches" numeric(6, 1) GENERATED ALWAYS AS (COALESCE("bust", 0) + COALESCE("waist", 0) + COALESCE("hips", 0) + COALESCE("chest", 0) + COALESCE("upper_arm_left", 0) + COALESCE("upper_arm_right", 0) + COALESCE("thigh_left", 0) + COALESCE("thigh_right", 0)) STORED,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cohorts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"start_date" date NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"token" varchar(255) NOT NULL,
	"invited_by" uuid NOT NULL,
	"status" "invitation_status" DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invitations_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "meal_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"meal_slot" integer NOT NULL,
	"protein" boolean DEFAULT false NOT NULL,
	"greens" boolean DEFAULT false NOT NULL,
	"fats" boolean DEFAULT false NOT NULL,
	"starch" boolean DEFAULT false NOT NULL,
	"hec_hunger" integer,
	"hec_energy" integer,
	"hec_cravings" integer,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_meal_slot_range" CHECK ("meal_slot" >= 1 AND "meal_slot" <= 5),
	CONSTRAINT "chk_hec_hunger_range" CHECK ("hec_hunger" IS NULL OR ("hec_hunger" >= 1 AND "hec_hunger" <= 10)),
	CONSTRAINT "chk_hec_energy_range" CHECK ("hec_energy" IS NULL OR ("hec_energy" >= 1 AND "hec_energy" <= 10)),
	CONSTRAINT "chk_hec_cravings_range" CHECK ("hec_cravings" IS NULL OR ("hec_cravings" >= 1 AND "hec_cravings" <= 10))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"name" varchar(255) NOT NULL,
	"role" "user_role" DEFAULT 'user' NOT NULL,
	"eating_plan" "eating_plan" DEFAULT '3_2_1',
	"enrolled_at" timestamp with time zone NOT NULL,
	"status" "user_status" DEFAULT 'invited' NOT NULL,
	"cohort_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "weekly_assessments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"week_of" date NOT NULL,
	"hunger" integer,
	"energy" integer,
	"cravings" integer,
	"total_hec" integer GENERATED ALWAYS AS ("hunger" + "energy" + "cravings") STORED,
	"sleep" integer,
	"mood" integer,
	"skin" integer,
	"digestion" integer,
	"pain" integer,
	"stress_management" integer,
	"total_vitality" integer GENERATED ALWAYS AS ("sleep" + "mood" + "skin" + "digestion" + "pain" + "stress_management") STORED,
	"scenario" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_hunger_range" CHECK ("hunger" IS NULL OR ("hunger" >= 1 AND "hunger" <= 10)),
	CONSTRAINT "chk_energy_range" CHECK ("energy" IS NULL OR ("energy" >= 1 AND "energy" <= 10)),
	CONSTRAINT "chk_cravings_range" CHECK ("cravings" IS NULL OR ("cravings" >= 1 AND "cravings" <= 10)),
	CONSTRAINT "chk_sleep_range" CHECK ("sleep" IS NULL OR ("sleep" >= 1 AND "sleep" <= 10)),
	CONSTRAINT "chk_mood_range" CHECK ("mood" IS NULL OR ("mood" >= 1 AND "mood" <= 10)),
	CONSTRAINT "chk_skin_range" CHECK ("skin" IS NULL OR ("skin" >= 1 AND "skin" <= 10)),
	CONSTRAINT "chk_digestion_range" CHECK ("digestion" IS NULL OR ("digestion" >= 1 AND "digestion" <= 10)),
	CONSTRAINT "chk_pain_range" CHECK ("pain" IS NULL OR ("pain" >= 1 AND "pain" <= 10)),
	CONSTRAINT "chk_stress_management_range" CHECK ("stress_management" IS NULL OR ("stress_management" >= 1 AND "stress_management" <= 10)),
	CONSTRAINT "chk_scenario_range" CHECK ("scenario" IS NULL OR ("scenario" >= 1 AND "scenario" <= 4))
);
--> statement-breakpoint
ALTER TABLE "body_measurements" ADD CONSTRAINT "body_measurements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_entries" ADD CONSTRAINT "meal_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_cohort_id_cohorts_id_fk" FOREIGN KEY ("cohort_id") REFERENCES "public"."cohorts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_assessments" ADD CONSTRAINT "weekly_assessments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "idx_measurement_user_week" ON "body_measurements" USING btree ("user_id","week_of");--> statement-breakpoint
CREATE INDEX "idx_measurement_user" ON "body_measurements" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_meal_user_date_slot" ON "meal_entries" USING btree ("user_id","date","meal_slot");--> statement-breakpoint
CREATE INDEX "idx_meal_user_date" ON "meal_entries" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "idx_user_email" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "idx_user_status" ON "users" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_user_cohort" ON "users" USING btree ("cohort_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_assessment_user_week" ON "weekly_assessments" USING btree ("user_id","week_of");--> statement-breakpoint
CREATE INDEX "idx_assessment_user" ON "weekly_assessments" USING btree ("user_id");