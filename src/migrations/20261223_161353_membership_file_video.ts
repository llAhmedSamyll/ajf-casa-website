import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "volunteers" ADD COLUMN "photo2_id" integer;
  ALTER TABLE "volunteers" ADD COLUMN "file_photos" boolean;
  ALTER TABLE "volunteers" ADD COLUMN "file_id_copy" boolean;
  ALTER TABLE "volunteers" ADD COLUMN "file_form" boolean;
  ALTER TABLE "site_settings" ADD COLUMN "video_show" boolean;
  ALTER TABLE "site_settings" ADD COLUMN "video_url" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "video_poster_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "video_duration" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "video_project_id" integer;
  ALTER TABLE "site_settings_locales" ADD COLUMN "video_title" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "video_text" varchar;
  ALTER TABLE "volunteers" ADD CONSTRAINT "volunteers_photo2_id_volunteer_files_id_fk" FOREIGN KEY ("photo2_id") REFERENCES "public"."volunteer_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_video_poster_id_media_id_fk" FOREIGN KEY ("video_poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_video_project_id_projects_id_fk" FOREIGN KEY ("video_project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "volunteers_photo2_idx" ON "volunteers" USING btree ("photo2_id");
  CREATE INDEX "site_settings_video_video_poster_idx" ON "site_settings" USING btree ("video_poster_id");
  CREATE INDEX "site_settings_video_video_project_idx" ON "site_settings" USING btree ("video_project_id");
  -- Membership fee is now 100 MAD and the file has 2 photos (client decision, 23 Dec 2026): update the published FAQ answer.
  UPDATE "site_settings_faq_locales" SET "answer" = 'بملء استمارة الانخراط الرسمية وتسليم ملف الانخراط: صورتان شمسيتان حديثتان، نسخة من البطاقة الوطنية للتعريف، الاستمارة موقعة، وواجب انخراط سنوي قدره 100 درهم، مع الموافقة على القانون الأساسي والداخلي للجمعية.'
    WHERE "_locale" = 'ar' AND "answer" LIKE '%50 درهم%';
  UPDATE "site_settings_faq_locales" SET "answer" = 'En remplissant le formulaire officiel d’adhésion et en remettant le dossier : deux photos d’identité récentes, une copie de la carte nationale d’identité, le formulaire signé et la cotisation annuelle de 100 dirhams, en approuvant les statuts et le règlement intérieur.'
    WHERE "_locale" = 'fr' AND "answer" LIKE '%50 dirhams%';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "volunteers" DROP CONSTRAINT "volunteers_photo2_id_volunteer_files_id_fk";
  
  ALTER TABLE "site_settings" DROP CONSTRAINT "site_settings_video_poster_id_media_id_fk";
  
  ALTER TABLE "site_settings" DROP CONSTRAINT "site_settings_video_project_id_projects_id_fk";
  
  DROP INDEX "volunteers_photo2_idx";
  DROP INDEX "site_settings_video_video_poster_idx";
  DROP INDEX "site_settings_video_video_project_idx";
  ALTER TABLE "volunteers" DROP COLUMN "photo2_id";
  ALTER TABLE "volunteers" DROP COLUMN "file_photos";
  ALTER TABLE "volunteers" DROP COLUMN "file_id_copy";
  ALTER TABLE "volunteers" DROP COLUMN "file_form";
  ALTER TABLE "site_settings" DROP COLUMN "video_show";
  ALTER TABLE "site_settings" DROP COLUMN "video_url";
  ALTER TABLE "site_settings" DROP COLUMN "video_poster_id";
  ALTER TABLE "site_settings" DROP COLUMN "video_duration";
  ALTER TABLE "site_settings" DROP COLUMN "video_project_id";
  ALTER TABLE "site_settings_locales" DROP COLUMN "video_title";
  ALTER TABLE "site_settings_locales" DROP COLUMN "video_text";`)
}
