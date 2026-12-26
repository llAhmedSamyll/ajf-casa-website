import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * 1. applications.certificate_number: the number printed on the certificate (AJF-2027-0001). Certificates already
 *    issued get theirs here, by year of the activity, oldest first. Their QR codes and links do not change.
 * 2. Impact figures: "auto" says whether a figure is typed or counted by the site. A figure whose Arabic label is
 *    about projects (مشروع / مشاريع) and not about people becomes automatic. The typed number stays stored, so
 *    choosing "manual" again in the settings brings it back.
 * Nothing is deleted. Three columns only become optional, because automatic figures need no typed value.
 */
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_settings_counters_auto" AS ENUM('manual', 'projects', 'projectsDone', 'activities', 'volunteers', 'hours', 'members', 'partners');
  ALTER TABLE "site_settings_counters" ALTER COLUMN "value" DROP NOT NULL;
  ALTER TABLE "site_settings_counters" ALTER COLUMN "source" DROP NOT NULL;
  ALTER TABLE "site_settings_counters" ALTER COLUMN "updated_on" DROP NOT NULL;
  ALTER TABLE "applications" ADD COLUMN "certificate_number" varchar;
  ALTER TABLE "site_settings_counters" ADD COLUMN "auto" "enum_site_settings_counters_auto" DEFAULT 'manual';
  CREATE UNIQUE INDEX "applications_certificate_number_idx" ON "applications" USING btree ("certificate_number");`)
  await db.execute(sql`
    UPDATE "applications" AS a SET "certificate_number" = 'AJF-' || x.y || '-' || lpad(x.n::text, greatest(4, length(x.n::text)), '0')
    FROM (
      SELECT id, y, row_number() OVER (PARTITION BY y ORDER BY "credited_at", id) AS n FROM (
        SELECT id, "credited_at", to_char(coalesce("opportunity_title_starts_at", "credited_at") AT TIME ZONE 'UTC', 'YYYY') AS y
        FROM "applications" WHERE "certificate_code" IS NOT NULL AND "credited_at" IS NOT NULL
      ) AS issued
    ) AS x WHERE a.id = x.id;`)
  await db.execute(sql`
    UPDATE "site_settings_counters" AS c SET "auto" = 'projects'
    WHERE EXISTS (
      SELECT 1 FROM "site_settings_counters_locales" AS l
      WHERE l."_parent_id" = c.id AND l."_locale" = 'ar'
        AND (l."label" LIKE '%مشروع%' OR l."label" LIKE '%مشاريع%')
        AND l."label" !~ '(مستفيد|أسرة|أسر|شخص|متطوع|عضو|مدينة|سن)'
    );`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "applications_certificate_number_idx";
  ALTER TABLE "site_settings_counters" ALTER COLUMN "value" SET NOT NULL;
  ALTER TABLE "site_settings_counters" ALTER COLUMN "source" SET NOT NULL;
  ALTER TABLE "site_settings_counters" ALTER COLUMN "updated_on" SET NOT NULL;
  ALTER TABLE "applications" DROP COLUMN "certificate_number";
  ALTER TABLE "site_settings_counters" DROP COLUMN "auto";
  DROP TYPE "public"."enum_site_settings_counters_auto";`)
}
