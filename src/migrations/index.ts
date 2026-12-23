import * as migration_20261223_102912_initial from './20261223_102912_initial';

export const migrations = [
  {
    up: migration_20261223_102912_initial.up,
    down: migration_20261223_102912_initial.down,
    name: '20261223_102912_initial'
  },
];
