import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_opportunities_domain" AS ENUM('solidarity', 'health', 'education', 'environment', 'social');
  CREATE TYPE "public"."enum_opportunities_startsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum_opportunities_endsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum_opportunities_applyuntil_tz" AS ENUM('Africa/Casablanca');
  ALTER TABLE "opportunities" ADD COLUMN "domain" "enum_opportunities_domain";
  ALTER TABLE "opportunities" ADD COLUMN "startsat_tz" "enum_opportunities_startsat_tz" DEFAULT 'Africa/Casablanca' NOT NULL;
  ALTER TABLE "opportunities" ADD COLUMN "endsat_tz" "enum_opportunities_endsat_tz" DEFAULT 'Africa/Casablanca' NOT NULL;
  ALTER TABLE "opportunities" ADD COLUMN "applyuntil_tz" "enum_opportunities_applyuntil_tz" DEFAULT 'Africa/Casablanca';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "opportunities" DROP COLUMN "domain";
  ALTER TABLE "opportunities" DROP COLUMN "startsat_tz";
  ALTER TABLE "opportunities" DROP COLUMN "endsat_tz";
  ALTER TABLE "opportunities" DROP COLUMN "applyuntil_tz";
  DROP TYPE "public"."enum_opportunities_domain";
  DROP TYPE "public"."enum_opportunities_startsat_tz";
  DROP TYPE "public"."enum_opportunities_endsat_tz";
  DROP TYPE "public"."enum_opportunities_applyuntil_tz";`)
}
