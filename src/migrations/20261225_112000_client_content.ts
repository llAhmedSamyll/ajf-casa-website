import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Data only (no table or column changes), from the association's comments of 25 December 2026. Each step runs only
 * where the value is missing, so nothing typed in the dashboard is overwritten and nothing is deleted:
 *  1. results of medical caravan 10, on that project if it exists and has no results yet;
 *  2. the association's only partner, added if missing (no logo: its publication must be allowed first);
 *     other partners are kept in the dashboard but no longer published;
 *  3. TikTok and YouTube accounts (as supplied in docs/BRIEF.md), added if that network is not listed yet;
 *  4. one name for the humanitarian domain where an older name was still stored.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  WITH caravan AS (
    SELECT DISTINCT "_parent_id" AS id FROM "projects_locales" WHERE "_locale" = 'ar' AND "title" LIKE '%قافلة%' AND "title" LIKE '%طبية%' AND "title" LIKE '%10%'
  )
  UPDATE "projects_locales" AS l
  SET "results" = CASE l."_locale" WHEN 'ar' THEN 'حوالي 120 أسرة، نحو 500 شخص' ELSE 'Environ 120 familles, près de 500 personnes' END
  FROM caravan WHERE l."_parent_id" = caravan.id AND l."results" IS NULL AND (SELECT count(*) FROM caravan) = 1;`)

  await db.execute(sql`
  WITH known AS (SELECT DISTINCT "_parent_id" AS id FROM "partners_locales" WHERE "name" LIKE '%بن مسيك%' OR "name" ILIKE '%ben m%sick%'),
  added AS (INSERT INTO "partners" ("order", "published") SELECT 0, true WHERE NOT EXISTS (SELECT 1 FROM known) RETURNING "id")
  INSERT INTO "partners_locales" ("name", "_locale", "_parent_id")
  SELECT v.name, v.locale::"_locales", added.id FROM added, (VALUES ('المديرية الإقليمية بن مسيك مولاي رشيد', 'ar'), ('Direction provinciale Ben M’Sick – Moulay Rachid', 'fr')) AS v(name, locale);`)
  await db.execute(sql`
  UPDATE "partners" SET "published" = false WHERE "published" AND "id" NOT IN (SELECT "_parent_id" FROM "partners_locales" WHERE "name" LIKE '%بن مسيك%' OR "name" ILIKE '%ben m%sick%');`)

  await db.execute(sql`
  INSERT INTO "site_settings_socials" ("_order", "_parent_id", "id", "platform", "url")
  SELECT (SELECT coalesce(max("_order"), 0) FROM "site_settings_socials" WHERE "_parent_id" = s."id") + v.pos, s."id", md5(random()::text || v.platform), v.platform::"enum_site_settings_socials_platform", v.url
  FROM "site_settings" AS s, (VALUES (1, 'tiktok', 'https://www.tiktok.com/@ajfcasa'), (2, 'youtube', 'https://www.youtube.com/@ajfcasa')) AS v(pos, platform, url)
  WHERE NOT EXISTS (SELECT 1 FROM "site_settings_socials" AS x WHERE x."_parent_id" = s."id" AND x."platform"::text = v.platform);`)

  await db.execute(sql`
  UPDATE "site_settings_domains_locales" AS l SET "title" = CASE l."_locale" WHEN 'ar' THEN 'العمل الإنساني' ELSE 'Action humanitaire' END
  FROM "site_settings_domains" AS d
  WHERE d."id" = l."_parent_id" AND d."key"::text = 'social' AND l."title" IN ('العمل الاجتماعي', 'العمل الاجتماعي والإنساني', 'Action sociale', 'Action sociale et humanitaire');`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Nothing to undo automatically: every value is edited in the dashboard.
}
