import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Only adds columns (all optional): trip details (departure, return, overnight, costs) on projects and missions,
 * documented results and a linked mission on projects, and the CNDP confirmation in Volunteer settings. No existing
 * record is changed. If national-ID collection was already switched on, it now waits for that confirmation;
 * the numbers and copies stored before stay as they are.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "opportunities_locales" ADD COLUMN "trip_departure" varchar;
  ALTER TABLE "opportunities_locales" ADD COLUMN "trip_return" varchar;
  ALTER TABLE "opportunities_locales" ADD COLUMN "trip_overnight" varchar;
  ALTER TABLE "opportunities_locales" ADD COLUMN "trip_costs" varchar;
  ALTER TABLE "projects" ADD COLUMN "opportunity_id" integer;
  ALTER TABLE "projects_locales" ADD COLUMN "results" varchar;
  ALTER TABLE "projects_locales" ADD COLUMN "trip_departure" varchar;
  ALTER TABLE "projects_locales" ADD COLUMN "trip_return" varchar;
  ALTER TABLE "projects_locales" ADD COLUMN "trip_overnight" varchar;
  ALTER TABLE "projects_locales" ADD COLUMN "trip_costs" varchar;
  ALTER TABLE "volunteer_settings" ADD COLUMN "national_id_declared" boolean DEFAULT false;
  ALTER TABLE "projects" ADD CONSTRAINT "projects_opportunity_id_opportunities_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunities"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "projects_opportunity_idx" ON "projects" USING btree ("opportunity_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "projects" DROP CONSTRAINT "projects_opportunity_id_opportunities_id_fk";
  
  DROP INDEX "projects_opportunity_idx";
  ALTER TABLE "opportunities_locales" DROP COLUMN "trip_departure";
  ALTER TABLE "opportunities_locales" DROP COLUMN "trip_return";
  ALTER TABLE "opportunities_locales" DROP COLUMN "trip_overnight";
  ALTER TABLE "opportunities_locales" DROP COLUMN "trip_costs";
  ALTER TABLE "projects" DROP COLUMN "opportunity_id";
  ALTER TABLE "projects_locales" DROP COLUMN "results";
  ALTER TABLE "projects_locales" DROP COLUMN "trip_departure";
  ALTER TABLE "projects_locales" DROP COLUMN "trip_return";
  ALTER TABLE "projects_locales" DROP COLUMN "trip_overnight";
  ALTER TABLE "projects_locales" DROP COLUMN "trip_costs";
  ALTER TABLE "volunteer_settings" DROP COLUMN "national_id_declared";`)
}
