import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_volunteers_gender" AS ENUM('male', 'female');
  ALTER TABLE "volunteers" ADD COLUMN "gender" "enum_volunteers_gender";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "volunteers" DROP COLUMN "gender";
  DROP TYPE "public"."enum_volunteers_gender";`)
}
