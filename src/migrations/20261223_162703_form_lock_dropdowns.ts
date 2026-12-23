import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_volunteers_education_level" AS ENUM('none', 'primary', 'middle', 'secondary', 'bac', 'vocational', 'bachelor', 'master', 'doctorate');
  CREATE TYPE "public"."enum_volunteers_edit_status" AS ENUM('locked', 'requested', 'approved');
  -- Education level was free text: map what people usually typed to the new list; anything else is
  -- cleared (and the profile marked incomplete) so the volunteer picks a value from the dropdown.
  ALTER TABLE "volunteers" ADD COLUMN "education_level_old" varchar;
  UPDATE "volunteers" SET "education_level_old" = "education_level";
  ALTER TABLE "volunteers" ALTER COLUMN "education_level" SET DATA TYPE "public"."enum_volunteers_education_level" USING (
    CASE
      WHEN "education_level" IS NULL OR btrim("education_level") = '' THEN NULL
      WHEN lower("education_level") ~ '(دكتور|doctor|phd)' THEN 'doctorate'
      WHEN lower("education_level") ~ '(ماستر|ماجستير|master|bac ?[+] ?5)' THEN 'master'
      WHEN lower("education_level") ~ '(إجازة|اجازة|licen|bachelor|bac ?[+] ?3|باكالوريا ?[+] ?3)' THEN 'bachelor'
      WHEN lower("education_level") ~ '(تقني|مهني|technic|professionnel|bts|dts|ofppt)' THEN 'vocational'
      WHEN lower("education_level") ~ '(باك|بكالوريا|baccalaur|^bac)' THEN 'bac'
      WHEN lower("education_level") ~ '(ثانوي|lyc|secondaire)' THEN 'secondary'
      WHEN lower("education_level") ~ '(إعدادي|اعدادي|coll[eè]ge)' THEN 'middle'
      WHEN lower("education_level") ~ '(ابتدائي|primaire)' THEN 'primary'
      ELSE NULL
    END
  )::"public"."enum_volunteers_education_level";
  UPDATE "volunteers" SET "profile_complete" = false WHERE "education_level" IS NULL AND "education_level_old" IS NOT NULL AND btrim("education_level_old") <> '';
  ALTER TABLE "volunteers" DROP COLUMN "education_level_old";
  ALTER TABLE "volunteers" ADD COLUMN "edit_status" "enum_volunteers_edit_status" DEFAULT 'locked';
  ALTER TABLE "volunteers" ADD COLUMN "edit_request_note" varchar;
  ALTER TABLE "volunteers" ADD COLUMN "edit_requested_at" timestamp(3) with time zone;
  ALTER TABLE "volunteers" ADD COLUMN "edit_approved_at" timestamp(3) with time zone;
  ALTER TABLE "volunteers" ADD COLUMN "edit_approved_by" varchar;
  CREATE INDEX "volunteers_edit_status_idx" ON "volunteers" USING btree ("edit_status");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "volunteers_edit_status_idx";
  ALTER TABLE "volunteers" ALTER COLUMN "education_level" SET DATA TYPE varchar;
  ALTER TABLE "volunteers" DROP COLUMN "edit_status";
  ALTER TABLE "volunteers" DROP COLUMN "edit_request_note";
  ALTER TABLE "volunteers" DROP COLUMN "edit_requested_at";
  ALTER TABLE "volunteers" DROP COLUMN "edit_approved_at";
  ALTER TABLE "volunteers" DROP COLUMN "edit_approved_by";
  DROP TYPE "public"."enum_volunteers_education_level";
  DROP TYPE "public"."enum_volunteers_edit_status";`)
}
