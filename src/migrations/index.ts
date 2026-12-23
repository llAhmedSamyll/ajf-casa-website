import * as migration_20261223_102912_initial from './20261223_102912_initial';
import * as migration_20261223_112003_phase2_content from './20261223_112003_phase2_content';
import * as migration_20261223_135701_phase3_site from './20261223_135701_phase3_site';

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
    name: '20261223_135701_phase3_site'
  },
];
