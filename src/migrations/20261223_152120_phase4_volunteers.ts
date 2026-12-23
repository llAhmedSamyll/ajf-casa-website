import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_volunteers_languages" AS ENUM('arabic', 'french', 'english', 'amazigh', 'spanish');
  CREATE TYPE "public"."enum_volunteers_skills" AS ENUM('graphicDesign', 'photography', 'videoEditing', 'programming', 'animation', 'crafts', 'training', 'communication', 'organization', 'marketing', 'writing', 'publicSpeaking', 'theatre');
  CREATE TYPE "public"."enum_volunteers_committees" AS ENUM('social', 'womenChildren', 'organizational', 'media', 'legal', 'finance', 'hr', 'medical', 'training', 'environment');
  CREATE TYPE "public"."enum_volunteers_marital_status" AS ENUM('single', 'married', 'divorced', 'widowed');
  CREATE TYPE "public"."enum_volunteers_prior_membership" AS ENUM('yes', 'no');
  CREATE TYPE "public"."enum_volunteers_account_status" AS ENUM('active', 'suspended');
  CREATE TYPE "public"."enum_volunteers_member_status" AS ENUM('applicant', 'member', 'former');
  CREATE TYPE "public"."enum_applications_status" AS ENUM('submitted', 'reviewing', 'accepted', 'waitlisted', 'rejected', 'withdrawn');
  CREATE TYPE "public"."enum_volunteer_files_kind" AS ENUM('photo', 'idCopy');
  CREATE TYPE "public"."enum_audit_logs_actor_type" AS ENUM('staff', 'volunteer', 'system');
  CREATE TABLE "volunteers_languages" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_volunteers_languages",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "volunteers_skills" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_volunteers_skills",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "volunteers_committees" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_volunteers_committees",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "volunteers_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "volunteers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"full_name" varchar,
  	"photo_id" integer,
  	"family_name" varchar,
  	"first_name" varchar,
  	"education_level" varchar,
  	"specialization" varchar,
  	"profession" varchar,
  	"national_id" varchar,
  	"address" varchar,
  	"marital_status" "enum_volunteers_marital_status",
  	"prior_membership" "enum_volunteers_prior_membership",
  	"prior_membership_when" varchar,
  	"prior_membership_name" varchar,
  	"other_skills" varchar,
  	"id_copy_id" integer,
  	"form_consent" boolean,
  	"form_consent_at" timestamp(3) with time zone,
  	"form_consent_version" varchar,
  	"birth_date" timestamp(3) with time zone,
  	"is_minor" boolean,
  	"guardian_consent" boolean,
  	"privacy_consent" boolean,
  	"privacy_consent_at" timestamp(3) with time zone,
  	"account_status" "enum_volunteers_account_status" DEFAULT 'active',
  	"member_status" "enum_volunteers_member_status" DEFAULT 'applicant',
  	"fee_paid_year" numeric,
  	"profile_complete" boolean,
  	"total_hours" numeric DEFAULT 0,
  	"notes" varchar,
  	"deletion_requested_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"username" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "applications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"reference" varchar NOT NULL,
  	"volunteer_id" integer,
  	"opportunity_id" integer,
  	"volunteer_name" varchar,
  	"opportunity_title_ar" varchar,
  	"opportunity_title_fr" varchar,
  	"opportunity_title_starts_at" timestamp(3) with time zone,
  	"opportunity_title_ends_at" timestamp(3) with time zone,
  	"opportunity_title_hours" numeric,
  	"status" "enum_applications_status" DEFAULT 'submitted' NOT NULL,
  	"assigned_to_id" integer,
  	"decided_at" timestamp(3) with time zone,
  	"decided_by_id" integer,
  	"motivation" varchar,
  	"internal_notes" varchar,
  	"attended_at" timestamp(3) with time zone,
  	"attendance_by_id" integer,
  	"hours_credited" numeric,
  	"credited_at" timestamp(3) with time zone,
  	"certificate_code" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "volunteer_files" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_volunteer_files_kind" DEFAULT 'photo' NOT NULL,
  	"owner_id" integer,
  	"prefix" varchar DEFAULT '',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "audit_logs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"action" varchar NOT NULL,
  	"actor_type" "enum_audit_logs_actor_type" NOT NULL,
  	"actor_id" varchar,
  	"actor_email" varchar,
  	"target_collection" varchar,
  	"target_id" varchar,
  	"summary" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "volunteer_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"applications_open" boolean DEFAULT true,
  	"collect_national_id" boolean DEFAULT false,
  	"notify_email" varchar,
  	"keep_closed_applications_months" numeric DEFAULT 12,
  	"keep_incomplete_accounts_months" numeric DEFAULT 6,
  	"keep_former_member_id_months" numeric DEFAULT 24,
  	"keep_audit_months" numeric DEFAULT 36,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "opportunities" ADD COLUMN "apply_until" timestamp(3) with time zone;
  ALTER TABLE "opportunities" ADD COLUMN "archived_at" timestamp(3) with time zone;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "volunteers_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "applications_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "volunteer_files_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "audit_logs_id" integer;
  ALTER TABLE "payload_preferences_rels" ADD COLUMN "volunteers_id" integer;
  ALTER TABLE "volunteers_languages" ADD CONSTRAINT "volunteers_languages_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."volunteers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "volunteers_skills" ADD CONSTRAINT "volunteers_skills_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."volunteers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "volunteers_committees" ADD CONSTRAINT "volunteers_committees_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."volunteers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "volunteers_sessions" ADD CONSTRAINT "volunteers_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."volunteers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "volunteers" ADD CONSTRAINT "volunteers_photo_id_volunteer_files_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."volunteer_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "volunteers" ADD CONSTRAINT "volunteers_id_copy_id_volunteer_files_id_fk" FOREIGN KEY ("id_copy_id") REFERENCES "public"."volunteer_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "applications" ADD CONSTRAINT "applications_volunteer_id_volunteers_id_fk" FOREIGN KEY ("volunteer_id") REFERENCES "public"."volunteers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "applications" ADD CONSTRAINT "applications_opportunity_id_opportunities_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "applications" ADD CONSTRAINT "applications_assigned_to_id_users_id_fk" FOREIGN KEY ("assigned_to_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "applications" ADD CONSTRAINT "applications_decided_by_id_users_id_fk" FOREIGN KEY ("decided_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "applications" ADD CONSTRAINT "applications_attendance_by_id_users_id_fk" FOREIGN KEY ("attendance_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "volunteer_files" ADD CONSTRAINT "volunteer_files_owner_id_volunteers_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."volunteers"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "volunteers_languages_order_idx" ON "volunteers_languages" USING btree ("order");
  CREATE INDEX "volunteers_languages_parent_idx" ON "volunteers_languages" USING btree ("parent_id");
  CREATE INDEX "volunteers_skills_order_idx" ON "volunteers_skills" USING btree ("order");
  CREATE INDEX "volunteers_skills_parent_idx" ON "volunteers_skills" USING btree ("parent_id");
  CREATE INDEX "volunteers_committees_order_idx" ON "volunteers_committees" USING btree ("order");
  CREATE INDEX "volunteers_committees_parent_idx" ON "volunteers_committees" USING btree ("parent_id");
  CREATE INDEX "volunteers_sessions_order_idx" ON "volunteers_sessions" USING btree ("_order");
  CREATE INDEX "volunteers_sessions_parent_id_idx" ON "volunteers_sessions" USING btree ("_parent_id");
  CREATE INDEX "volunteers_full_name_idx" ON "volunteers" USING btree ("full_name");
  CREATE INDEX "volunteers_photo_idx" ON "volunteers" USING btree ("photo_id");
  CREATE INDEX "volunteers_id_copy_idx" ON "volunteers" USING btree ("id_copy_id");
  CREATE INDEX "volunteers_profile_complete_idx" ON "volunteers" USING btree ("profile_complete");
  CREATE INDEX "volunteers_updated_at_idx" ON "volunteers" USING btree ("updated_at");
  CREATE INDEX "volunteers_created_at_idx" ON "volunteers" USING btree ("created_at");
  CREATE UNIQUE INDEX "volunteers_email_idx" ON "volunteers" USING btree ("email");
  CREATE UNIQUE INDEX "volunteers_username_idx" ON "volunteers" USING btree ("username");
  CREATE UNIQUE INDEX "applications_reference_idx" ON "applications" USING btree ("reference");
  CREATE INDEX "applications_volunteer_idx" ON "applications" USING btree ("volunteer_id");
  CREATE INDEX "applications_opportunity_idx" ON "applications" USING btree ("opportunity_id");
  CREATE INDEX "applications_status_idx" ON "applications" USING btree ("status");
  CREATE INDEX "applications_assigned_to_idx" ON "applications" USING btree ("assigned_to_id");
  CREATE INDEX "applications_decided_by_idx" ON "applications" USING btree ("decided_by_id");
  CREATE INDEX "applications_attendance_by_idx" ON "applications" USING btree ("attendance_by_id");
  CREATE UNIQUE INDEX "applications_certificate_code_idx" ON "applications" USING btree ("certificate_code");
  CREATE INDEX "applications_updated_at_idx" ON "applications" USING btree ("updated_at");
  CREATE INDEX "applications_created_at_idx" ON "applications" USING btree ("created_at");
  CREATE UNIQUE INDEX "volunteer_opportunity_idx" ON "applications" USING btree ("volunteer_id","opportunity_id");
  CREATE INDEX "volunteer_files_owner_idx" ON "volunteer_files" USING btree ("owner_id");
  CREATE INDEX "volunteer_files_updated_at_idx" ON "volunteer_files" USING btree ("updated_at");
  CREATE INDEX "volunteer_files_created_at_idx" ON "volunteer_files" USING btree ("created_at");
  CREATE UNIQUE INDEX "volunteer_files_filename_idx" ON "volunteer_files" USING btree ("filename");
  CREATE INDEX "audit_logs_action_idx" ON "audit_logs" USING btree ("action");
  CREATE INDEX "audit_logs_target_id_idx" ON "audit_logs" USING btree ("target_id");
  CREATE INDEX "audit_logs_updated_at_idx" ON "audit_logs" USING btree ("updated_at");
  CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_volunteers_fk" FOREIGN KEY ("volunteers_id") REFERENCES "public"."volunteers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_applications_fk" FOREIGN KEY ("applications_id") REFERENCES "public"."applications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_volunteer_files_fk" FOREIGN KEY ("volunteer_files_id") REFERENCES "public"."volunteer_files"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_audit_logs_fk" FOREIGN KEY ("audit_logs_id") REFERENCES "public"."audit_logs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_volunteers_fk" FOREIGN KEY ("volunteers_id") REFERENCES "public"."volunteers"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_volunteers_id_idx" ON "payload_locked_documents_rels" USING btree ("volunteers_id");
  CREATE INDEX "payload_locked_documents_rels_applications_id_idx" ON "payload_locked_documents_rels" USING btree ("applications_id");
  CREATE INDEX "payload_locked_documents_rels_volunteer_files_id_idx" ON "payload_locked_documents_rels" USING btree ("volunteer_files_id");
  CREATE INDEX "payload_locked_documents_rels_audit_logs_id_idx" ON "payload_locked_documents_rels" USING btree ("audit_logs_id");
  CREATE INDEX "payload_preferences_rels_volunteers_id_idx" ON "payload_preferences_rels" USING btree ("volunteers_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "volunteers_languages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "volunteers_skills" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "volunteers_committees" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "volunteers_sessions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "volunteers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "applications" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "volunteer_files" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "audit_logs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "volunteer_settings" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "volunteers_languages" CASCADE;
  DROP TABLE "volunteers_skills" CASCADE;
  DROP TABLE "volunteers_committees" CASCADE;
  DROP TABLE "volunteers_sessions" CASCADE;
  DROP TABLE "volunteers" CASCADE;
  DROP TABLE "applications" CASCADE;
  DROP TABLE "volunteer_files" CASCADE;
  DROP TABLE "audit_logs" CASCADE;
  DROP TABLE "volunteer_settings" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_volunteers_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_applications_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_volunteer_files_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_audit_logs_fk";
  
  ALTER TABLE "payload_preferences_rels" DROP CONSTRAINT "payload_preferences_rels_volunteers_fk";
  
  DROP INDEX "payload_locked_documents_rels_volunteers_id_idx";
  DROP INDEX "payload_locked_documents_rels_applications_id_idx";
  DROP INDEX "payload_locked_documents_rels_volunteer_files_id_idx";
  DROP INDEX "payload_locked_documents_rels_audit_logs_id_idx";
  DROP INDEX "payload_preferences_rels_volunteers_id_idx";
  ALTER TABLE "opportunities" DROP COLUMN "apply_until";
  ALTER TABLE "opportunities" DROP COLUMN "archived_at";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "volunteers_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "applications_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "volunteer_files_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "audit_logs_id";
  ALTER TABLE "payload_preferences_rels" DROP COLUMN "volunteers_id";
  DROP TYPE "public"."enum_volunteers_languages";
  DROP TYPE "public"."enum_volunteers_skills";
  DROP TYPE "public"."enum_volunteers_committees";
  DROP TYPE "public"."enum_volunteers_marital_status";
  DROP TYPE "public"."enum_volunteers_prior_membership";
  DROP TYPE "public"."enum_volunteers_account_status";
  DROP TYPE "public"."enum_volunteers_member_status";
  DROP TYPE "public"."enum_applications_status";
  DROP TYPE "public"."enum_volunteer_files_kind";
  DROP TYPE "public"."enum_audit_logs_actor_type";`)
}
