import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_volunteers_id_doc_type" AS ENUM('cin', 'passport');
  ALTER TYPE "public"."enum_volunteers_member_status" ADD VALUE 'pending' BEFORE 'member';
  ALTER TYPE "public"."enum_volunteers_member_status" ADD VALUE 'rejected' BEFORE 'former';
  ALTER TABLE "volunteers" ADD COLUMN "id_doc_type" "enum_volunteers_id_doc_type";
  ALTER TABLE "volunteers" ADD COLUMN "id_copy_back_id" integer;
  ALTER TABLE "volunteers" ADD COLUMN "membership_note" varchar;
  ALTER TABLE "volunteers" ADD COLUMN "membership_submitted_at" timestamp(3) with time zone;
  ALTER TABLE "volunteers" ADD COLUMN "membership_decided_at" timestamp(3) with time zone;
  ALTER TABLE "volunteers" ADD COLUMN "membership_decided_by" varchar;
  ALTER TABLE "volunteers" ADD CONSTRAINT "volunteers_id_copy_back_id_volunteer_files_id_fk" FOREIGN KEY ("id_copy_back_id") REFERENCES "public"."volunteer_files"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "volunteers_id_copy_back_idx" ON "volunteers" USING btree ("id_copy_back_id");
  CREATE INDEX "volunteers_member_status_idx" ON "volunteers" USING btree ("member_status");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "volunteers" DROP CONSTRAINT "volunteers_id_copy_back_id_volunteer_files_id_fk";
  
  ALTER TABLE "volunteers" ALTER COLUMN "member_status" SET DATA TYPE text;
  ALTER TABLE "volunteers" ALTER COLUMN "member_status" SET DEFAULT 'applicant'::text;
  DROP TYPE "public"."enum_volunteers_member_status";
  CREATE TYPE "public"."enum_volunteers_member_status" AS ENUM('applicant', 'member', 'former');
  ALTER TABLE "volunteers" ALTER COLUMN "member_status" SET DEFAULT 'applicant'::"public"."enum_volunteers_member_status";
  ALTER TABLE "volunteers" ALTER COLUMN "member_status" SET DATA TYPE "public"."enum_volunteers_member_status" USING "member_status"::"public"."enum_volunteers_member_status";
  DROP INDEX "volunteers_id_copy_back_idx";
  DROP INDEX "volunteers_member_status_idx";
  ALTER TABLE "volunteers" DROP COLUMN "id_doc_type";
  ALTER TABLE "volunteers" DROP COLUMN "id_copy_back_id";
  ALTER TABLE "volunteers" DROP COLUMN "membership_note";
  ALTER TABLE "volunteers" DROP COLUMN "membership_submitted_at";
  ALTER TABLE "volunteers" DROP COLUMN "membership_decided_at";
  ALTER TABLE "volunteers" DROP COLUMN "membership_decided_by";
  DROP TYPE "public"."enum_volunteers_id_doc_type";`)
}
