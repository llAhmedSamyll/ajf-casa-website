import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { randomBytes } from 'node:crypto'

type Pair = { ar: string; fr: string }

/**
 * Approved public content from CONTENT-PACK-AR-FR.md (sections 3, 9 and 11), written once into
 * the new, empty tables. Editors change it in the admin afterwards; nothing personal or financial.
 */
const DOMAINS: { key: string; title: Pair; text: Pair }[] = [
  { key: 'solidarity', title: { ar: 'التضامن والمساعدة الاجتماعية', fr: 'Solidarité et aide sociale' },
    text: { ar: 'قوافل تضامنية وقفف غذائية وملابس شتوية للأسر في المناطق النائية، مثل قافلة ورزازات وقفة رمضان.', fr: 'Caravanes solidaires, paniers alimentaires et vêtements d’hiver pour les familles des zones éloignées, comme la caravane de Ouarzazate et le panier de Ramadan.' } },
  { key: 'health', title: { ar: 'الصحة', fr: 'Santé' },
    text: { ar: 'قوافل طبية بفحوصات وأدوية، وحملات تبرع بالدم بتنسيق مع الجهات الصحية المختصة.', fr: 'Caravanes médicales avec consultations et médicaments, et campagnes de don du sang en coordination avec les services de santé compétents.' } },
  { key: 'social', title: { ar: 'العمل الإنساني', fr: 'Action humanitaire' },
    text: { ar: 'زيارات دور المسنين، ومبادرات «التفاتة دفء» لفائدة الأشخاص بدون مأوى، وإفطار عابر سبيل في رمضان.', fr: 'Visites en maison de retraite, initiatives « Iltifata Difaa » au profit des personnes sans abri, et ftour du passant pendant le Ramadan.' } },
  { key: 'environment', title: { ar: 'البيئة والمواطنة', fr: 'Environnement et citoyenneté' },
    text: { ar: 'حملات تنظيف المساجد والفضاءات العامة وترسيخ قيم المواطنة لدى الشباب.', fr: 'Campagnes de nettoyage des mosquées et des espaces publics, et promotion des valeurs citoyennes chez les jeunes.' } },
  { key: 'education', title: { ar: 'التعليم والتأطير', fr: 'Éducation et encadrement' },
    text: { ar: 'دعم التمدرس بمستلزمات مدرسية ضمن القوافل، وتأطير وتكوين المتطوعين عبر لجان الجمعية.', fr: 'Soutien à la scolarisation par des fournitures scolaires lors des caravanes, et encadrement et formation des bénévoles au sein des commissions de l’association.' } },
]

const TIMELINE: { period: Pair; text: Pair }[] = [
  { period: { ar: '20 مارس 2016', fr: '20 mars 2016' }, text: { ar: 'تأسيس الجمعية بدار الشباب الجولان، سيدي عثمان، الدار البيضاء، بسبعة مؤسسين', fr: 'Fondation de l’association à la Maison des Jeunes Al Jaulan, Sidi Othmane, Casablanca, par sept fondateurs' } },
  { period: { ar: '13 ديسمبر 2025', fr: '13 décembre 2025' }, text: { ar: 'التفاتة دفء – النسخة 3 لفائدة الأشخاص بدون مأوى', fr: '« Iltifata Difaa » – 3e édition au profit des personnes sans abri' } },
  { period: { ar: '10 يناير 2026', fr: '10 janvier 2026' }, text: { ar: 'حملة التبرع بالدم مع المركز الجهوي لتحاقن الدم ومبادرة «دير يديك»', fr: 'Campagne de don du sang avec le Centre régional de transfusion sanguine et l’initiative « Dir Yeddek »' } },
  { period: { ar: 'فبراير 2026', fr: 'Février 2026' }, text: { ar: 'قفة رمضان 11 (الدفعة الأولى: 25 أسرة) والقافلة الطبية وقافلة الدفء 10 إلى الحوز', fr: 'Panier de Ramadan 11 (première tranche : 25 familles) et caravane médicale et de chaleur 10 vers Al Haouz' } },
  { period: { ar: 'رمضان 2026', fr: 'Ramadan 2026' }, text: { ar: 'إفطار عابر سبيل 11: 400 وجبة', fr: 'Ftour du passant 11 : 400 repas' } },
  { period: { ar: '27 يونيو 2026', fr: '27 juin 2026' }, text: { ar: 'زيارة دار المسنين عين الشق', fr: 'Visite à la maison de retraite d’Aïn Chock' } },
  { period: { ar: '11 يوليو 2026', fr: '11 juillet 2026' }, text: { ar: 'حملة تنظيف مسجد الضحى، المعاريف', fr: 'Campagne de nettoyage de la mosquée Addouha, Maârif' } },
  { period: { ar: 'ديسمبر 2026', fr: 'Décembre 2026' }, text: { ar: 'تحضير القافلة التضامنية 11 «شتاء أكثر دفئًا» إلى ورزازات', fr: 'Préparation de la caravane solidaire 11 « Un hiver plus chaud » vers Ouarzazate' } },
]

const FAQ: { question: Pair; answer: Pair }[] = [
  { question: { ar: 'كيف أتطوع مع الجمعية؟', fr: 'Comment devenir bénévole ?' },
    answer: { ar: 'من قسم فرص التطوع في الموقع: اختر فرصة مفتوحة واملأ استمارة التقديم، وسيتواصل معك فريق الجمعية.', fr: 'Depuis la section des opportunités de bénévolat du site : choisissez une opportunité ouverte et remplissez le formulaire, l’équipe vous contactera.' } },
  { question: { ar: 'كيف أنخرط عضوًا؟', fr: 'Comment adhérer à l’association ?' },
    answer: { ar: 'بملء استمارة العضوية الرسمية، مع نسخة من بطاقة التعريف الوطنية وواجب انخراط سنوي قدره 50 درهمًا، والموافقة على القانون الأساسي والداخلي للجمعية.', fr: 'En remplissant le formulaire officiel d’adhésion, avec une copie de la carte d’identité nationale et une cotisation annuelle de 50 dirhams, et en approuvant les statuts et le règlement intérieur.' } },
  { question: { ar: 'ما اللجان التي يمكنني الانضمام إليها؟', fr: 'Quelles commissions puis-je rejoindre ?' },
    answer: { ar: 'الأعمال الاجتماعية، المرأة والطفل، التنظيمية، الإعلام والتواصل، القانونية، المالية، الموارد البشرية، الطبية، التأطير والتكوين، البيئية.', fr: 'Action sociale, femme et enfant, organisation, média et communication, juridique, finances, ressources humaines, médicale, encadrement et formation, environnement.' } },
  { question: { ar: 'كيف أتبرع؟', fr: 'Comment faire un don ?' },
    answer: { ar: 'بتحويل بنكي إلى حساب الجمعية من صفحة التبرع، أو بتبرع عيني، ثم تأكيد التبرع عبر واتساب.', fr: 'Par virement bancaire sur le compte de l’association depuis la page Faire un don, ou par un don en nature, puis confirmation par WhatsApp.' } },
  { question: { ar: 'أين تعمل الجمعية؟', fr: 'Où l’association agit-elle ?' },
    answer: { ar: 'مقرها سيدي عثمان بالدار البيضاء، وأنشطتها تمتد إلى مناطق أخرى مثل ورزازات والحوز عبر القوافل.', fr: 'Son siège est à Sidi Othmane, Casablanca, et ses actions s’étendent à d’autres régions comme Ouarzazate et Al Haouz à travers ses caravanes.' } },
  { question: { ar: 'كيف أتابع أنشطتكم؟', fr: 'Comment suivre vos activités ?' },
    answer: { ar: 'عبر إنستجرام وتيك توك ويوتيوب @ajfcasa وفيسبوك @jeunesse.future.', fr: 'Sur Instagram, TikTok et YouTube @ajfcasa, et Facebook @jeunesse.future.' } },
]

const rowId = () => randomBytes(12).toString('hex')

async function seedContent(db: MigrateUpArgs['db']) {
  const found = await db.execute(sql`SELECT id FROM "site_settings" ORDER BY id LIMIT 1`)
  let parent = (found.rows[0] as { id?: number } | undefined)?.id
  if (!parent) {
    const created = await db.execute(sql`INSERT INTO "site_settings" ("updated_at", "created_at") VALUES (now(), now()) RETURNING id`)
    parent = (created.rows[0] as { id: number }).id
  }

  for (const [order, d] of DOMAINS.entries()) {
    const id = rowId()
    await db.execute(sql`INSERT INTO "site_settings_domains" ("_order", "_parent_id", "id", "key") VALUES (${order + 1}, ${parent}, ${id}, ${d.key})`)
    for (const locale of ['ar', 'fr'] as const)
      await db.execute(sql`INSERT INTO "site_settings_domains_locales" ("title", "text", "_locale", "_parent_id") VALUES (${d.title[locale]}, ${d.text[locale]}, ${locale}, ${id})`)
  }
  for (const [order, t] of TIMELINE.entries()) {
    const id = rowId()
    await db.execute(sql`INSERT INTO "site_settings_timeline" ("_order", "_parent_id", "id") VALUES (${order + 1}, ${parent}, ${id})`)
    for (const locale of ['ar', 'fr'] as const)
      await db.execute(sql`INSERT INTO "site_settings_timeline_locales" ("period", "text", "_locale", "_parent_id") VALUES (${t.period[locale]}, ${t.text[locale]}, ${locale}, ${id})`)
  }
  for (const [order, f] of FAQ.entries()) {
    const id = rowId()
    await db.execute(sql`INSERT INTO "site_settings_faq" ("_order", "_parent_id", "id") VALUES (${order + 1}, ${parent}, ${id})`)
    for (const locale of ['ar', 'fr'] as const)
      await db.execute(sql`INSERT INTO "site_settings_faq_locales" ("question", "answer", "_locale", "_parent_id") VALUES (${f.question[locale]}, ${f.answer[locale]}, ${locale}, ${id})`)
  }

  // Phase 2 seeded a single page: the "about" text. Mark it so the site finds it.
  await db.execute(sql`UPDATE "pages" SET "key" = 'about' WHERE (SELECT count(*) FROM "pages") = 1`)
}


export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_key" AS ENUM('about', 'privacy', 'transparency');
  CREATE TYPE "public"."enum_site_settings_domains_key" AS ENUM('solidarity', 'health', 'social', 'environment', 'education');
  CREATE TABLE "site_settings_timeline" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer
  );
  
  CREATE TABLE "site_settings_timeline_locales" (
  	"period" varchar NOT NULL,
  	"text" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings_domains" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" "enum_site_settings_domains_key" NOT NULL
  );
  
  CREATE TABLE "site_settings_domains_locales" (
  	"title" varchar NOT NULL,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "site_settings_faq_locales" (
  	"question" varchar NOT NULL,
  	"answer" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings_donation_outcomes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"amount" numeric NOT NULL
  );
  
  CREATE TABLE "site_settings_donation_outcomes_locales" (
  	"label" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  ALTER TABLE "pages" ADD COLUMN "key" "enum_pages_key";
  ALTER TABLE "site_settings_timeline" ADD CONSTRAINT "site_settings_timeline_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings_timeline" ADD CONSTRAINT "site_settings_timeline_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_timeline_locales" ADD CONSTRAINT "site_settings_timeline_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings_timeline"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_domains" ADD CONSTRAINT "site_settings_domains_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_domains_locales" ADD CONSTRAINT "site_settings_domains_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings_domains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_faq" ADD CONSTRAINT "site_settings_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_faq_locales" ADD CONSTRAINT "site_settings_faq_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_donation_outcomes" ADD CONSTRAINT "site_settings_donation_outcomes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_donation_outcomes_locales" ADD CONSTRAINT "site_settings_donation_outcomes_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings_donation_outcomes"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "site_settings_timeline_order_idx" ON "site_settings_timeline" USING btree ("_order");
  CREATE INDEX "site_settings_timeline_parent_id_idx" ON "site_settings_timeline" USING btree ("_parent_id");
  CREATE INDEX "site_settings_timeline_image_idx" ON "site_settings_timeline" USING btree ("image_id");
  CREATE UNIQUE INDEX "site_settings_timeline_locales_locale_parent_id_unique" ON "site_settings_timeline_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_settings_timeline_locales_parent_id_idx" ON "site_settings_timeline_locales" USING btree ("_parent_id");
  CREATE INDEX "site_settings_domains_order_idx" ON "site_settings_domains" USING btree ("_order");
  CREATE INDEX "site_settings_domains_parent_id_idx" ON "site_settings_domains" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "site_settings_domains_locales_locale_parent_id_unique" ON "site_settings_domains_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_settings_domains_locales_parent_id_idx" ON "site_settings_domains_locales" USING btree ("_parent_id");
  CREATE INDEX "site_settings_faq_order_idx" ON "site_settings_faq" USING btree ("_order");
  CREATE INDEX "site_settings_faq_parent_id_idx" ON "site_settings_faq" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "site_settings_faq_locales_locale_parent_id_unique" ON "site_settings_faq_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_settings_faq_locales_parent_id_idx" ON "site_settings_faq_locales" USING btree ("_parent_id");
  CREATE INDEX "site_settings_donation_outcomes_order_idx" ON "site_settings_donation_outcomes" USING btree ("_order");
  CREATE INDEX "site_settings_donation_outcomes_parent_id_idx" ON "site_settings_donation_outcomes" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "site_settings_donation_outcomes_locales_locale_parent_id_uni" ON "site_settings_donation_outcomes_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_settings_donation_outcomes_locales_parent_id_idx" ON "site_settings_donation_outcomes_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "pages_key_idx" ON "pages" USING btree ("key");`)

  await seedContent(db)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_timeline" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_timeline_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_domains" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_domains_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_faq" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_faq_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_donation_outcomes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_donation_outcomes_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "site_settings_timeline" CASCADE;
  DROP TABLE "site_settings_timeline_locales" CASCADE;
  DROP TABLE "site_settings_domains" CASCADE;
  DROP TABLE "site_settings_domains_locales" CASCADE;
  DROP TABLE "site_settings_faq" CASCADE;
  DROP TABLE "site_settings_faq_locales" CASCADE;
  DROP TABLE "site_settings_donation_outcomes" CASCADE;
  DROP TABLE "site_settings_donation_outcomes_locales" CASCADE;
  DROP INDEX "pages_key_idx";
  ALTER TABLE "pages" DROP COLUMN "key";
  DROP TYPE "public"."enum_pages_key";
  DROP TYPE "public"."enum_site_settings_domains_key";`)
}
