// Map files and stored maps carry a schemaVersion. Every map is read through upgradeMap, so a
// future schema change has one place to migrate older maps.

import { type WardleyMap, CURRENT_SCHEMA_VERSION } from './types';

export function upgradeMap(raw: unknown): WardleyMap {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('upgradeMap: input is not an object');
  }
  const version = Number((raw as Record<string, unknown>).schemaVersion);
  if (version === CURRENT_SCHEMA_VERSION) return raw as WardleyMap;
  // Future migrations are chained here, e.g. if (version === 1) return upgradeV1toV2(raw);
  throw new Error(`upgradeMap: unsupported schemaVersion ${version}`);
}
