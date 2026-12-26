import * as migration_20261223_102912_initial from './20261223_102912_initial';
import * as migration_20261223_112003_phase2_content from './20261223_112003_phase2_content';
import * as migration_20261223_135701_phase3_site from './20261223_135701_phase3_site';
import * as migration_20261223_152120_phase4_volunteers from './20261223_152120_phase4_volunteers';
import * as migration_20261223_160113_design_hero_carousel from './20261223_160113_design_hero_carousel';
import * as migration_20261223_160539_mission_domain_timezone from './20261223_160539_mission_domain_timezone';
import * as migration_20261223_161353_membership_file_video from './20261223_161353_membership_file_video';
import * as migration_20261223_162703_form_lock_dropdowns from './20261223_162703_form_lock_dropdowns';
import * as migration_20261223_163121_membership_review from './20261223_163121_membership_review';
import * as migration_20261223_171708_users_name from './20261223_171708_users_name';
import * as migration_20261224_163924_volunteer_gender from './20261224_163924_volunteer_gender';
import * as migration_20261224_170605_volunteer_file_owner_backfill from './20261224_170605_volunteer_file_owner_backfill';
import * as migration_20261224_183648_remove_ten_years_counter from './20261224_183648_remove_ten_years_counter';
import * as migration_20261225_081713_email_verification from './20261225_081713_email_verification';
import * as migration_20261225_111023_caravan_details_guardian from './20261225_111023_caravan_details_guardian';
import * as migration_20261225_112000_client_content from './20261225_112000_client_content';
import * as migration_20261226_102557_certificate_number_auto_counters from './20261226_102557_certificate_number_auto_counters';

export const migrations = [
  {
    up: migration_20261223_102912_initial.up,
    down: migration_20261223_102912_initial.down,
    name: '20261223_102912_initial',
  },
  {
    up: migration_20261223_112003_phase2_content.up,
    down: migration_20261223_112003_phase2_content.down,
    name: '20261223_112003_phase2_content',
  },
  {
    up: migration_20261223_135701_phase3_site.up,
    down: migration_20261223_135701_phase3_site.down,
    name: '20261223_135701_phase3_site',
  },
  {
    up: migration_20261223_152120_phase4_volunteers.up,
    down: migration_20261223_152120_phase4_volunteers.down,
    name: '20261223_152120_phase4_volunteers',
  },
  {
    up: migration_20261223_160113_design_hero_carousel.up,
    down: migration_20261223_160113_design_hero_carousel.down,
    name: '20261223_160113_design_hero_carousel',
  },
  {
    up: migration_20261223_160539_mission_domain_timezone.up,
    down: migration_20261223_160539_mission_domain_timezone.down,
    name: '20261223_160539_mission_domain_timezone',
  },
  {
    up: migration_20261223_161353_membership_file_video.up,
    down: migration_20261223_161353_membership_file_video.down,
    name: '20261223_161353_membership_file_video',
  },
  {
    up: migration_20261223_162703_form_lock_dropdowns.up,
    down: migration_20261223_162703_form_lock_dropdowns.down,
    name: '20261223_162703_form_lock_dropdowns',
  },
  {
    up: migration_20261223_163121_membership_review.up,
    down: migration_20261223_163121_membership_review.down,
    name: '20261223_163121_membership_review',
  },
  {
    up: migration_20261223_171708_users_name.up,
    down: migration_20261223_171708_users_name.down,
    name: '20261223_171708_users_name',
  },
  {
    up: migration_20261224_163924_volunteer_gender.up,
    down: migration_20261224_163924_volunteer_gender.down,
    name: '20261224_163924_volunteer_gender',
  },
  {
    up: migration_20261224_170605_volunteer_file_owner_backfill.up,
    down: migration_20261224_170605_volunteer_file_owner_backfill.down,
    name: '20261224_170605_volunteer_file_owner_backfill',
  },
  {
    up: migration_20261224_183648_remove_ten_years_counter.up,
    down: migration_20261224_183648_remove_ten_years_counter.down,
    name: '20261224_183648_remove_ten_years_counter',
  },
  {
    up: migration_20261225_081713_email_verification.up,
    down: migration_20261225_081713_email_verification.down,
    name: '20261225_081713_email_verification',
  },
  {
    up: migration_20261225_111023_caravan_details_guardian.up,
    down: migration_20261225_111023_caravan_details_guardian.down,
    name: '20261225_111023_caravan_details_guardian',
  },
  {
    up: migration_20261225_112000_client_content.up,
    down: migration_20261225_112000_client_content.down,
    name: '20261225_112000_client_content',
  },
  {
    up: migration_20261226_102557_certificate_number_auto_counters.up,
    down: migration_20261226_102557_certificate_number_auto_counters.down,
    name: '20261226_102557_certificate_number_auto_counters'
  },
];
