import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Adds the two e-mail confirmation dates. Only adds: no existing record is changed, so existing accounts
 * start unconfirmed and confirm before their next event. The five old donation campaign columns, which the
 * site stopped using on 2026-12-25, are deliberately left in the database with their values.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "volunteers" ADD COLUMN "email_verified_at" timestamp(3) with time zone;
  ALTER TABLE "volunteers" ADD COLUMN "email_verification_sent_at" timestamp(3) with time zone;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "volunteers" DROP COLUMN "email_verified_at";
  ALTER TABLE "volunteers" DROP COLUMN "email_verification_sent_at";`)
}
