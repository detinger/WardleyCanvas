// SIM-01: Scenario CRUD + pure delta engine.
// applyScenarioChanges() MUST never mutate the baseline map.

import {
  type WardleyMap,
  type Scenario,
  type DecisionRecord,
  type Id,
  generateId,
} from '@wardley-canvas/core/domain/types';

const SCENARIOS_KEY = 'wardleyStudio.scenarios';

// ---------------------------------------------------------------------------
// Storage helpers
// ---------------------------------------------------------------------------

type ScenarioStore = Record<Id, Scenario[]>; // keyed by mapId

function readStore(): ScenarioStore {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SCENARIOS_KEY);
    return raw ? (JSON.parse(raw) as ScenarioStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: ScenarioStore): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SCENARIOS_KEY, JSON.stringify(store));
}

// ---------------------------------------------------------------------------
// Public CRUD
// ---------------------------------------------------------------------------

export function listScenarios(mapId: Id): Scenario[] {
  return readStore()[mapId] ?? [];
}

export function loadScenario(mapId: Id, scenarioId: Id): Scenario | null {
  return listScenarios(mapId).find((s) => s.id === scenarioId) ?? null;
}

export function createScenario(
  mapId: Id,
  baselineRevision: number,
  name: string,
  description?: string,
  baseline?: WardleyMap,
): Scenario {
  const now = new Date().toISOString();
  const scenario: Scenario = {
    id: generateId('sc'),
    name,
    baselineMapId: mapId,
    baselineRevision,
    ...(baseline ? { baseline: structuredClone(baseline) } : {}),
    description,
    assumptions: [],
    changes: [],
    consequences: [],
    createdAt: now,
    updatedAt: now,
  };
  const store = readStore();
  store[mapId] = [...(store[mapId] ?? []), scenario];
  writeStore(store);
  return scenario;
}

export function saveScenario(scenario: Scenario): void {
  const store = readStore();
  const list = store[scenario.baselineMapId] ?? [];
  const idx = list.findIndex((s) => s.id === scenario.id);
  const stored = idx >= 0 ? list[idx] : undefined;
  // The baseline snapshot is immutable: whatever the caller passes, keep the stored one
  const updated: Scenario = {
    ...scenario,
    ...(stored?.baseline ? { baseline: stored.baseline } : {}),
    updatedAt: new Date().toISOString(),
  };
  store[scenario.baselineMapId] =
    idx >= 0 ? list.map((s) => (s.id === scenario.id ? updated : s)) : [...list, updated];
  writeStore(store);
}

export function deleteScenario(mapId: Id, scenarioId: Id): void {
  const store = readStore();
  store[mapId] = (store[mapId] ?? []).filter((s) => s.id !== scenarioId);
  writeStore(store);
}

/**
 * The map a scenario is compared against: its snapshot, else the saved version
 * with the scenario's baseline revision, else (legacy) the current map.
 */
export function resolveBaseline(
  scenario: Scenario,
  current: WardleyMap,
  versions: { map: WardleyMap }[],
): { map: WardleyMap; source: 'snapshot' | 'version' | 'current' } {
  if (scenario.baseline) return { map: scenario.baseline, source: 'snapshot' };
  const version = versions.find((v) => v.map.revision === scenario.baselineRevision);
  if (version) return { map: version.map, source: 'version' };
  return { map: current, source: 'current' };
}

export {
  applyScenarioChanges,
  summarizeChange,
  type ChangeSummary,
} from '@wardley-canvas/core/scenario/changes';

// ---------------------------------------------------------------------------
// Decision record helpers (SIM-05)
// ---------------------------------------------------------------------------

const DECISIONS_KEY = 'wardleyStudio.decisions';

type DecisionStore = DecisionRecord[];

function readDecisions(): DecisionStore {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DECISIONS_KEY);
    return raw ? (JSON.parse(raw) as DecisionStore) : [];
  } catch {
    return [];
  }
}

function writeDecisions(records: DecisionStore): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(DECISIONS_KEY, JSON.stringify(records));
}

export function listDecisions(mapId: Id): DecisionRecord[] {
  return readDecisions().filter((d) => d.baselineMapId === mapId);
}

/** Create a new immutable decision record. Superseding is done by creating a
 *  new record with supersedesId pointing at the old one — old record is never modified. */
export function createDecisionRecord(record: Omit<DecisionRecord, 'id'>): DecisionRecord {
  const newRecord: DecisionRecord = { ...record, id: generateId('dr') };
  const all = readDecisions();
  writeDecisions([...all, newRecord]);
  return newRecord;
}

export function getDecisionRecord(id: Id): DecisionRecord | null {
  return readDecisions().find((d) => d.id === id) ?? null;
}
