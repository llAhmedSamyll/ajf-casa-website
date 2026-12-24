import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Data only (no table or column changes). Removes the "10 سنوات عطاء" entry from the impact numbers in
 * Site settings, by decision of the association: the badge is gone from the hero, and this is the entry it
 * came from, so it must not appear in the impact section either. Every other impact number is kept.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    DELETE FROM "site_settings_counters" AS c
    USING "site_settings_counters_locales" AS l
    WHERE l."_parent_id" = c."id" AND l."label" LIKE '%سنوات%' AND l."label" LIKE '%عطاء%';`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Nothing to restore: if ever wanted again, an administrator can add the number in Site settings.
}
