import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Data only (no schema change). Photos and ID copies uploaded by the team in the admin were saved
 * without an owner, so the owner-only rule hid them from the volunteer's own account. Give each such
 * file to the volunteer whose record uses it. Files that already have an owner are left untouched.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "volunteer_files" AS f SET "owner_id" = v."id"
    FROM "volunteers" AS v
    WHERE f."owner_id" IS NULL
      AND f."id" IN (v."photo_id", v."photo2_id", v."id_copy_id", v."id_copy_back_id");`)
}

/** Nothing to undo safely: we cannot tell which owners were set by this migration. */
export async function down(_args: MigrateDownArgs): Promise<void> {}
