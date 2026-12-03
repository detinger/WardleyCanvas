// SIM-02/04/05: Scenario comparison view.
// Left panel (380px): assumptions, changes (delta), consequences, decision record.
// Right panel: delta summary + rules findings.

import { Link, useParams } from 'react-router-dom';
import * as React from 'react';

import {
  ArrowLeft,
  Plus,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle,
  Download,
  X,
} from 'lucide-react';
import { loadMap, listVersions } from '@/hooks/use-persistence';
import { useHydrated } from '@/hooks/use-hydrated';
import {
  loadScenario,
  saveScenario,
  summarizeChange,
  createDecisionRecord,
  listDecisions,
  listScenarios,
  resolveBaseline,
  applyScenarioChanges,
} from '@/hooks/use-scenarios';
import { renderMapSVG } from '@/renderer/svg-export';
import { buildDecisionPacket } from '@wardley-canvas/core/analysis/decision-packet';
import {
  runScenarioRules,
  allFindings,
  SCENARIO_RULES,
} from '@wardley-canvas/core/analysis/scenario-rules';
import {
  type Scenario,
  type ScenarioAssumption,
  type ScenarioConsequence,
  type ScenarioChange,
  type WardleyMap,
  type Confidence,
  generateId,
} from '@wardley-canvas/core/domain/types';

type PanelTab = 'assumptions' | 'changes' | 'consequences' | 'rules' | 'decision';

export default function ScenarioPage() {
  const { mapId, scenarioId } = useParams() as { mapId: string; scenarioId: string };

  const [map] = React.useState(() => loadMap(mapId));
  const [scenario, setScenario] = React.useState(() => loadScenario(mapId, scenarioId));
  const [activeTab, setActiveTab] = React.useState<PanelTab>('changes');
  const [disabledRules, setDisabledRules] = React.useState<Set<string>>(new Set());

  const updateScenario = React.useCallback((fn: (prev: Scenario) => Scenario) => {
    setScenario((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      saveScenario(next);
      return next;
    });
  }, []);

  // SIM-01: compare against the immutable baseline, never the live map
  const resolved = React.useMemo(
    () => (map && scenario ? resolveBaseline(scenario, map, listVersions(mapId)) : null),
    [map, scenario, mapId],
  );
  const baseline = resolved?.map ?? null;

  const scenarioChanges = scenario?.changes;
  const ruleResults = React.useMemo(() => {
    if (!baseline || !scenarioChanges) return [];
    return runScenarioRules(baseline, scenarioChanges, disabledRules);
  }, [baseline, scenarioChanges, disabledRules]);

  const findings = allFindings(ruleResults);
  const errorCount = findings.filter((f) => f.severity === 'error').length;
  const warnCount = findings.filter((f) => f.severity === 'warning').length;

  const hydrated = useHydrated();
  if (!hydrated) {
    return <main id="main-content" style={{ flex: 1 }} aria-busy="true" />;
  }

  if (!map || !scenario || !baseline || !resolved) {
    return (
      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Scenario or map not found.</p>
      </main>
    );
  }

  const tabs: { id: PanelTab; label: string; badge?: number }[] = [
    { id: 'changes', label: 'Changes', badge: scenario.changes.length },
    { id: 'assumptions', label: 'Assumptions', badge: scenario.assumptions.length },
    { id: 'consequences', label: 'Consequences', badge: scenario.consequences.length },
    {
      id: 'rules',
      label: 'Rules',
      badge: errorCount + warnCount > 0 ? errorCount + warnCount : undefined,
    },
    { id: 'decision', label: 'Decision' },
  ];

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      mapId: map.id,
      mapTitle: map.title,
      baselineRevision: scenario.baselineRevision,
      scenario,
      ruleFindings: findings,
      baseline,
      decisions: listDecisions(mapId).filter(
        (d) => d.selectedScenarioId === scenarioId || d.rejectedScenarioIds.includes(scenarioId),
      ),
      notice:
        'Results shown are conditional consequences of explicit assumptions — not predictions of future states.',
    };
    const json = JSON.stringify(payload, null, 2);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = `${map.title.replace(/\s+/g, '-').toLowerCase()}-${scenario.name.replace(/\s+/g, '-').toLowerCase()}-scenario.json`;
    a.click();
  };

  return (
    <main
      id="main-content"
      style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
    >
      {/* Top bar */}
      <div
        style={{
          height: 52,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '0 16px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg-elevated)',
          flexShrink: 0,
        }}
      >
        <Link
          to={`/maps/${mapId}/scenarios`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 13,
            color: 'var(--text-muted)',
            textDecoration: 'none',
          }}
        >
          <ArrowLeft size={13} /> Scenarios
        </Link>
        <span style={{ color: 'var(--border-strong)' }}>/</span>
        <span
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--text)',
            flex: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {scenario.name}
        </span>
        {errorCount > 0 && <RulesBadge count={errorCount} kind="error" />}
        {warnCount > 0 && <RulesBadge count={warnCount} kind="warning" />}
        <button
          onClick={handleExport}
          style={{
            height: 30,
            padding: '0 10px',
            borderRadius: 6,
            border: '1px solid var(--border)',
            background: 'none',
            cursor: 'pointer',
            fontSize: 12,
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <Download size={12} /> Export
        </button>
      </div>

      {/* Body */}
      <div className="scenario-layout">
        {/* Left panel — 380px configuration (Section 4.5) */}
        <div className="scenario-config">
          {/* Sub-tabs */}
          <div
            role="tablist"
            style={{
              display: 'flex',
              borderBottom: '1px solid var(--border)',
              overflowX: 'auto',
              flexShrink: 0,
            }}
          >
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={activeTab === t.id}
                onClick={() => setActiveTab(t.id)}
                style={{
                  height: 38,
                  padding: '0 10px',
                  borderTop: 'none',
                  borderLeft: 'none',
                  borderRight: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: activeTab === t.id ? 650 : 400,
                  color: activeTab === t.id ? 'var(--primary)' : 'var(--text-muted)',
                  borderBottom:
                    activeTab === t.id ? '2px solid var(--primary)' : '2px solid transparent',
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                {t.label}
                {t.badge !== undefined && t.badge > 0 && (
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 650,
                      borderRadius: 999,
                      padding: '0 4px',
                      lineHeight: '16px',
                      background: t.id === 'rules' ? 'var(--error-soft)' : 'var(--primary-soft)',
                      color: t.id === 'rules' ? 'var(--error)' : 'var(--primary)',
                    }}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Panel content */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 14 }}>
            {activeTab === 'changes' && (
              <ChangesPanel map={baseline} scenario={scenario} onUpdate={updateScenario} />
            )}
            {activeTab === 'assumptions' && (
              <AssumptionsPanel scenario={scenario} onUpdate={updateScenario} />
            )}
            {activeTab === 'consequences' && (
              <ConsequencesPanel scenario={scenario} onUpdate={updateScenario} />
            )}
            {activeTab === 'rules' && (
              <RulesPanel
                results={ruleResults}
                disabledRules={disabledRules}
                onToggleRule={(id) => {
                  setDisabledRules((prev) => {
                    const next = new Set(prev);
                    if (next.has(id)) next.delete(id);
                    else next.add(id);
                    return next;
                  });
                }}
              />
            )}
            {activeTab === 'decision' && (
              <DecisionPanel
                mapId={mapId}
                scenario={scenario}
                baseline={baseline}
                findings={findings}
              />
            )}
          </div>
        </div>

        {/* Right panel — delta overview */}
        <div className="scenario-results">
          <DeltaOverview
            map={baseline}
            baselineSource={resolved.source}
            scenario={scenario}
            findings={findings}
          />
        </div>
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Changes panel (SIM-02) — add scenario changes
// ---------------------------------------------------------------------------

function ChangesPanel({
  map,
  scenario,
  onUpdate,
}: {
  map: WardleyMap;
  scenario: Scenario;
  onUpdate: (fn: (s: Scenario) => Scenario) => void;
}) {
  const [showForm, setShowForm] = React.useState(false);
  const [changeKind, setChangeKind] = React.useState<
    'move-evolution' | 'move-visibility' | 'add-element' | 'remove-element'
  >('move-evolution');
  const [elementId, setElementId] = React.useState('');
  const [targetValue, setTargetValue] = React.useState('0.5');
  const [rationale, setRationale] = React.useState('');
  const [newElName, setNewElName] = React.useState('');
  const [newElEv, setNewElEv] = React.useState('0.2');
  const [newElVis, setNewElVis] = React.useState('0.7');

  const handleAdd = () => {
    let change: ScenarioChange | null = null;
    const el = map.elements.find((e) => e.id === elementId);

    if (changeKind === 'move-evolution' && el) {
      change = {
        kind: 'move-evolution',
        elementId,
        from: el.evolution,
        to: parseFloat(targetValue),
        rationale,
      };
    } else if (changeKind === 'move-visibility' && el) {
      change = {
        kind: 'move-visibility',
        elementId,
        from: el.visibility,
        to: parseFloat(targetValue),
        rationale,
      };
    } else if (changeKind === 'remove-element' && elementId) {
      change = { kind: 'remove-element', elementId, rationale };
    } else if (changeKind === 'add-element' && newElName.trim()) {
      change = {
        kind: 'add-element',
        element: {
          id: generateId('el'),
          kind: 'component',
          name: newElName.trim(),
          componentType: 'unspecified',
          evolution: parseFloat(newElEv),
          visibility: parseFloat(newElVis),
        },
        rationale,
      };
    }

    if (!change) return;
    onUpdate((s) => ({ ...s, changes: [...s.changes, change] }));
    setRationale('');
    setShowForm(false);
  };

  const handleRemove = (idx: number) => {
    onUpdate((s) => ({ ...s, changes: s.changes.filter((_, i) => i !== idx) }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
        Changes define what differs from the baseline. Each change requires explicit rationale.
      </p>

      {scenario.changes.map((change, idx) => {
        const summary = summarizeChange(change, map);
        return (
          <div
            key={idx}
            style={{
              padding: 10,
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: 'var(--bg-elevated)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 6,
                marginBottom: 4,
              }}
            >
              <div>
                <span style={{ fontSize: 16, marginRight: 6, fontFamily: 'monospace' }}>
                  {summary.icon}
                </span>
                <span style={{ fontSize: 12, fontWeight: 650, color: 'var(--text)' }}>
                  {summary.label}
                </span>
              </div>
              <button
                onClick={() => handleRemove(idx)}
                aria-label="Remove change"
                style={{
                  width: 22,
                  height: 22,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 4,
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-subtle)',
                  flexShrink: 0,
                }}
              >
                <X size={11} />
              </button>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>
              {summary.detail}
            </div>
            {summary.rationale && (
              <div style={{ fontSize: 11, color: 'var(--text-subtle)', fontStyle: 'italic' }}>
                "{summary.rationale}"
              </div>
            )}
          </div>
        );
      })}

      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          style={{
            height: 30,
            padding: '0 10px',
            borderRadius: 6,
            border: '1px solid var(--border)',
            background: 'none',
            cursor: 'pointer',
            fontSize: 12,
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <Plus size={12} /> Add change
        </button>
      ) : (
        <div
          style={{
            padding: 12,
            borderRadius: 8,
            border: '1px solid var(--primary)',
            background: 'var(--bg-elevated)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div>
            <label htmlFor="sc-change-type" style={labelStyle}>
              Change type
            </label>
            <select
              id="sc-change-type"
              value={changeKind}
              onChange={(e) => setChangeKind(e.target.value as typeof changeKind)}
              style={inputStyle}
            >
              <option value="move-evolution">Move evolution</option>
              <option value="move-visibility">Move visibility</option>
              <option value="remove-element">Remove element</option>
              <option value="add-element">Add element</option>
            </select>
          </div>

          {changeKind !== 'add-element' && (
            <div>
              <label htmlFor="sc-element" style={labelStyle}>
                Element
              </label>
              <select
                id="sc-element"
                value={elementId}
                onChange={(e) => setElementId(e.target.value)}
                style={inputStyle}
              >
                <option value="">— select —</option>
                {map.elements.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.kind})
                  </option>
                ))}
              </select>
            </div>
          )}

          {(changeKind === 'move-evolution' || changeKind === 'move-visibility') && (
            <div>
              <label htmlFor="sc-target-value-0-1" style={labelStyle}>
                Target value (0–1)
              </label>
              <input
                id="sc-target-value-0-1"
                type="number"
                min={0}
                max={1}
                step={0.01}
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                style={inputStyle}
              />
            </div>
          )}

          {changeKind === 'add-element' && (
            <>
              <div>
                <label htmlFor="sc-element-name" style={labelStyle}>
                  Element name
                </label>
                <input
                  id="sc-element-name"
                  value={newElName}
                  onChange={(e) => setNewElName(e.target.value)}
                  style={inputStyle}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label htmlFor="sc-evolution" style={labelStyle}>
                    Evolution
                  </label>
                  <input
                    id="sc-evolution"
                    type="number"
                    min={0}
                    max={1}
                    step={0.01}
                    value={newElEv}
                    onChange={(e) => setNewElEv(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label htmlFor="sc-visibility" style={labelStyle}>
                    Visibility
                  </label>
                  <input
                    id="sc-visibility"
                    type="number"
                    min={0}
                    max={1}
                    step={0.01}
                    value={newElVis}
                    onChange={(e) => setNewElVis(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="sc-rationale" style={labelStyle}>
              Rationale *
            </label>
            <textarea
              id="sc-rationale"
              value={rationale}
              onChange={(e) => setRationale(e.target.value)}
              rows={2}
              placeholder="Why is this change part of the scenario?"
              style={{ ...inputStyle, height: 'auto', resize: 'vertical', padding: '7px 9px' }}
            />
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={() => setShowForm(false)} style={secondaryBtn}>
              Cancel
            </button>
            <button
              onClick={handleAdd}
              disabled={
                !rationale.trim() ||
                (changeKind !== 'add-element' && !elementId) ||
                (changeKind === 'add-element' && !newElName.trim())
              }
              style={{
                ...primaryBtn,
                opacity:
                  !rationale.trim() ||
                  (changeKind !== 'add-element' && !elementId) ||
                  (changeKind === 'add-element' && !newElName.trim())
                    ? 0.5
                    : 1,
              }}
            >
              Add
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Assumptions panel (SIM-04)
// ---------------------------------------------------------------------------

function AssumptionsPanel({
  scenario,
  onUpdate,
}: {
  scenario: Scenario;
  onUpdate: (fn: (s: Scenario) => Scenario) => void;
}) {
  const [showForm, setShowForm] = React.useState(false);
  const [statement, setStatement] = React.useState('');
  const [confidence, setConfidence] = React.useState<Confidence>('medium');
  const [signal, setSignal] = React.useState('');

  const handleAdd = () => {
    if (!statement.trim()) return;
    const a: ScenarioAssumption = {
      id: generateId('sa'),
      statement: statement.trim(),
      confidence,
      evidenceIds: [],
      invalidationSignals: signal.trim() ? [signal.trim()] : [],
    };
    onUpdate((s) => ({ ...s, assumptions: [...s.assumptions, a] }));
    setStatement('');
    setConfidence('medium');
    setSignal('');
    setShowForm(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
        Assumptions bound the scenario. Results are conditional on these holding.
      </p>
      {scenario.assumptions.map((a) => (
        <div
          key={a.id}
          style={{
            padding: 10,
            borderRadius: 8,
            border: '1px solid var(--border)',
            background: 'var(--bg-elevated)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 6,
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--text)', lineHeight: 1.4, flex: 1 }}>
              {a.statement}
            </span>
            <button
              onClick={() =>
                onUpdate((s) => ({ ...s, assumptions: s.assumptions.filter((x) => x.id !== a.id) }))
              }
              style={{
                width: 22,
                height: 22,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 4,
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                color: 'var(--text-subtle)',
                flexShrink: 0,
              }}
            >
              <X size={11} />
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
            <ConfidencePip confidence={a.confidence} />
            {a.invalidationSignals.map((sig, i) => (
              <span key={i} style={{ fontSize: 11, color: 'var(--text-subtle)' }}>
                Signal: {sig}
              </span>
            ))}
          </div>
        </div>
      ))}
      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          style={{
            height: 30,
            padding: '0 10px',
            borderRadius: 6,
            border: '1px solid var(--border)',
            background: 'none',
            cursor: 'pointer',
            fontSize: 12,
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <Plus size={12} /> Add assumption
        </button>
      ) : (
        <div
          style={{
            padding: 12,
            borderRadius: 8,
            border: '1px solid var(--primary)',
            background: 'var(--bg-elevated)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div>
            <label htmlFor="sc-assumption" style={labelStyle}>
              Assumption *
            </label>
            <textarea
              id="sc-assumption"
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
              rows={2}
              placeholder="E.g. Competitor will release an open-source CRM within 18 months"
              style={{ ...inputStyle, height: 'auto', resize: 'vertical', padding: '7px 9px' }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <label htmlFor="sc-confidence" style={labelStyle}>
                Confidence
              </label>
              <select
                id="sc-confidence"
                value={confidence}
                onChange={(e) => setConfidence(e.target.value as Confidence)}
                style={inputStyle}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label htmlFor="sc-invalidation-signal" style={labelStyle}>
                Invalidation signal
              </label>
              <input
                id="sc-invalidation-signal"
                value={signal}
                onChange={(e) => setSignal(e.target.value)}
                placeholder="What would disprove this?"
                style={inputStyle}
              />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={() => setShowForm(false)} style={secondaryBtn}>
              Cancel
            </button>
            <button
              onClick={handleAdd}
              disabled={!statement.trim()}
              style={{ ...primaryBtn, opacity: statement.trim() ? 1 : 0.5 }}
            >
              Add
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Consequences panel (SIM-04)
// ---------------------------------------------------------------------------

function ConsequencesPanel({
  scenario,
  onUpdate,
}: {
  scenario: Scenario;
  onUpdate: (fn: (s: Scenario) => Scenario) => void;
}) {
  const [showForm, setShowForm] = React.useState(false);
  const [description, setDescription] = React.useState('');
  const [direction, setDirection] = React.useState<ScenarioConsequence['direction']>('unknown');
  const [magnitude, setMagnitude] = React.useState<ScenarioConsequence['magnitude']>('unknown');
  const [confidence, setConfidence] = React.useState<Confidence>('low');
  const [uncertainty, setUncertainty] = React.useState('');

  const handleAdd = () => {
    if (!description.trim()) return;
    const c: ScenarioConsequence = {
      id: generateId('sq'),
      affectedIds: [],
      description: description.trim(),
      direction,
      magnitude,
      confidence,
      evidenceIds: [],
      uncertaintyNotes: uncertainty.trim() || undefined,
    };
    onUpdate((s) => ({ ...s, consequences: [...s.consequences, c] }));
    setDescription('');
    setDirection('unknown');
    setMagnitude('unknown');
    setConfidence('low');
    setUncertainty('');
    setShowForm(false);
  };

  const dirIcon = { improves: '↑', worsens: '↓', mixed: '↕', unknown: '?' } as const;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
        Consequences are <strong>conditional outcomes</strong> if the assumptions hold — not
        predictions.
      </p>
      {scenario.consequences.map((c) => (
        <div
          key={c.id}
          style={{
            padding: 10,
            borderRadius: 8,
            border: '1px solid var(--border)',
            background: 'var(--bg-elevated)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 6,
            }}
          >
            <div style={{ flex: 1 }}>
              <span
                style={{
                  fontSize: 18,
                  marginRight: 6,
                  fontFamily: 'monospace',
                  color:
                    c.direction === 'improves'
                      ? 'var(--success)'
                      : c.direction === 'worsens'
                        ? 'var(--error)'
                        : 'var(--text-muted)',
                }}
              >
                {dirIcon[c.direction]}
              </span>
              <span style={{ fontSize: 12, color: 'var(--text)', lineHeight: 1.4 }}>
                {c.description}
              </span>
            </div>
            <button
              onClick={() =>
                onUpdate((s) => ({
                  ...s,
                  consequences: s.consequences.filter((x) => x.id !== c.id),
                }))
              }
              style={{
                width: 22,
                height: 22,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 4,
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                color: 'var(--text-subtle)',
                flexShrink: 0,
              }}
            >
              <X size={11} />
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
            <ConfidencePip confidence={c.confidence} />
            <span style={{ fontSize: 11, color: 'var(--text-subtle)' }}>
              {c.magnitude} magnitude
            </span>
          </div>
          {c.uncertaintyNotes && (
            <p
              style={{
                fontSize: 11,
                color: 'var(--text-subtle)',
                margin: '4px 0 0',
                fontStyle: 'italic',
              }}
            >
              {c.uncertaintyNotes}
            </p>
          )}
        </div>
      ))}
      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          style={{
            height: 30,
            padding: '0 10px',
            borderRadius: 6,
            border: '1px solid var(--border)',
            background: 'none',
            cursor: 'pointer',
            fontSize: 12,
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <Plus size={12} /> Add consequence
        </button>
      ) : (
        <div
          style={{
            padding: 12,
            borderRadius: 8,
            border: '1px solid var(--primary)',
            background: 'var(--bg-elevated)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div>
            <label htmlFor="sc-description" style={labelStyle}>
              Description *
            </label>
            <textarea
              id="sc-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="What conditional outcome might follow if the assumptions hold?"
              style={{ ...inputStyle, height: 'auto', resize: 'vertical', padding: '7px 9px' }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <div>
              <label htmlFor="sc-direction" style={labelStyle}>
                Direction
              </label>
              <select
                id="sc-direction"
                value={direction}
                onChange={(e) => setDirection(e.target.value as typeof direction)}
                style={inputStyle}
              >
                <option value="improves">Improves</option>
                <option value="worsens">Worsens</option>
                <option value="mixed">Mixed</option>
                <option value="unknown">Unknown</option>
              </select>
            </div>
            <div>
              <label htmlFor="sc-magnitude" style={labelStyle}>
                Magnitude
              </label>
              <select
                id="sc-magnitude"
                value={magnitude}
                onChange={(e) => setMagnitude(e.target.value as typeof magnitude)}
                style={inputStyle}
              >
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
                <option value="unknown">Unknown</option>
              </select>
            </div>
            <div>
              <label htmlFor="sc-confidence-2" style={labelStyle}>
                Confidence
              </label>
              <select
                id="sc-confidence-2"
                value={confidence}
                onChange={(e) => setConfidence(e.target.value as Confidence)}
                style={inputStyle}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="sc-uncertainty-notes" style={labelStyle}>
              Uncertainty notes
            </label>
            <input
              id="sc-uncertainty-notes"
              value={uncertainty}
              onChange={(e) => setUncertainty(e.target.value)}
              placeholder="What would change this outcome?"
              style={inputStyle}
            />
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={() => setShowForm(false)} style={secondaryBtn}>
              Cancel
            </button>
            <button
              onClick={handleAdd}
              disabled={!description.trim()}
              style={{ ...primaryBtn, opacity: description.trim() ? 1 : 0.5 }}
            >
              Add
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Rules panel (SIM-03)
// ---------------------------------------------------------------------------

function RulesPanel({
  results,
  disabledRules,
  onToggleRule,
}: {
  results: ReturnType<typeof runScenarioRules>;
  disabledRules: Set<string>;
  onToggleRule: (id: string) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
        Rules are deterministic, inspectable, and versioned. Disable a rule to see how findings
        change.
      </p>
      {SCENARIO_RULES.map((rule) => {
        const result = results.find((r) => r.ruleId === rule.id);
        const disabled = disabledRules.has(rule.id);
        const ruleFindings = result?.findings ?? [];
        return (
          <div
            key={rule.id}
            style={{
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: 'var(--bg-elevated)',
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px' }}>
              <input
                type="checkbox"
                id={`rule-${rule.id}`}
                checked={!disabled}
                onChange={() => onToggleRule(rule.id)}
                style={{ cursor: 'pointer' }}
              />
              <label
                htmlFor={`rule-${rule.id}`}
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: disabled ? 'var(--text-subtle)' : 'var(--text)',
                  cursor: 'pointer',
                  flex: 1,
                }}
              >
                {rule.name}
                <span style={{ fontSize: 10, color: 'var(--text-subtle)', marginLeft: 6 }}>
                  v{rule.version}
                </span>
              </label>
              {ruleFindings.length > 0 && (
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 650,
                    color:
                      ruleFindings[0]?.severity === 'error' ? 'var(--error)' : 'var(--warning)',
                    background:
                      ruleFindings[0]?.severity === 'error'
                        ? 'var(--error-soft)'
                        : 'var(--warning-soft)',
                    borderRadius: 999,
                    padding: '1px 6px',
                  }}
                >
                  {ruleFindings.length}
                </span>
              )}
            </div>
            <div
              style={{
                padding: '0 10px 8px',
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 6,
              }}
            >
              <p style={{ fontSize: 11, color: 'var(--text-subtle)', margin: 0 }}>
                {rule.description}
              </p>
              {ruleFindings.map((f, i) => (
                <div
                  key={i}
                  style={{
                    marginTop: 6,
                    padding: '6px 8px',
                    borderRadius: 6,
                    background:
                      f.severity === 'error'
                        ? 'var(--error-soft)'
                        : f.severity === 'warning'
                          ? 'var(--warning-soft)'
                          : 'var(--info-soft)',
                    fontSize: 11,
                    color: 'var(--text)',
                  }}
                >
                  <div style={{ fontWeight: 650, marginBottom: 2 }}>{f.title}</div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>{f.explanation}</div>
                  <div style={{ color: 'var(--text-subtle)', fontStyle: 'italic' }}>
                    Limitation: {f.limitations}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Decision record panel (SIM-05)
// ---------------------------------------------------------------------------

function DecisionPanel({
  mapId,
  scenario,
  baseline,
  findings,
}: {
  mapId: string;
  scenario: Scenario;
  baseline: WardleyMap;
  findings: ReturnType<typeof allFindings>;
}) {
  const [decisions, setDecisions] = React.useState(() => listDecisions(mapId));
  const otherScenarios = React.useMemo(
    () => listScenarios(mapId).filter((s) => s.id !== scenario.id),
    [mapId, scenario.id],
  );
  const [showForm, setShowForm] = React.useState(false);
  const [rationale, setRationale] = React.useState('');
  const [owner, setOwner] = React.useState('');
  const [reviewAt, setReviewAt] = React.useState('');
  const [expectedSignals, setExpectedSignals] = React.useState('');
  const [stopConditions, setStopConditions] = React.useState('');
  const [rejected, setRejected] = React.useState<string[]>([]);
  const [supersedesId, setSupersedesId] = React.useState('');

  const thisDecisions = decisions.filter((d) => d.selectedScenarioId === scenario.id);
  const supersededIds = new Set(decisions.map((d) => d.supersedesId).filter(Boolean));
  const lines = (text: string) =>
    text
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean);

  const handleCreate = () => {
    if (!rationale.trim()) return;
    const record = createDecisionRecord({
      baselineMapId: mapId,
      baselineRevision: scenario.baselineRevision,
      selectedScenarioId: scenario.id,
      rejectedScenarioIds: rejected,
      rationale: rationale.trim(),
      owner: owner.trim() || undefined,
      decidedAt: new Date().toISOString(),
      reviewAt: reviewAt || undefined,
      expectedSignals: lines(expectedSignals),
      stopConditions: lines(stopConditions),
      ...(supersedesId ? { supersedesId } : {}),
    });
    setDecisions((prev) => [...prev, record]);
    setRationale('');
    setOwner('');
    setReviewAt('');
    setExpectedSignals('');
    setStopConditions('');
    setRejected([]);
    setSupersedesId('');
    setShowForm(false);
  };

  const exportPacket = () => {
    const names: Record<string, string> = Object.fromEntries(
      listScenarios(mapId).map((s) => [s.id, s.name]),
    );
    const md = buildDecisionPacket({
      baseline,
      scenario,
      findings,
      decisions: thisDecisions,
      scenarioNames: names,
      generatedAt: new Date().toISOString().slice(0, 10),
    });
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }));
    a.href = url;
    a.download = `${scenario.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'scenario'}-decision-packet.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
        Decision records are immutable. To change a decision, record a new one that supersedes it.
      </p>
      {thisDecisions.map((d) => (
        <article
          key={d.id}
          aria-label={`Decision of ${new Date(d.decidedAt).toLocaleDateString()}`}
          style={{
            padding: 10,
            borderRadius: 8,
            border: `1px solid ${supersededIds.has(d.id) ? 'var(--border)' : 'var(--success)'}`,
            background: supersededIds.has(d.id) ? 'var(--bg-elevated)' : 'var(--success-soft)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <CheckCircle size={12} color="var(--success)" aria-hidden="true" />
            <span style={{ fontSize: 12, fontWeight: 650, color: 'var(--text)' }}>
              {supersededIds.has(d.id) ? 'Decision (superseded)' : 'Decision recorded'}
            </span>
            <span style={{ fontSize: 11, color: 'var(--text-subtle)', marginLeft: 'auto' }}>
              {new Date(d.decidedAt).toLocaleDateString()}
            </span>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text)', margin: '0 0 4px', lineHeight: 1.4 }}>
            {d.rationale}
          </p>
          {d.owner && (
            <div style={{ fontSize: 11, color: 'var(--text-subtle)' }}>Owner: {d.owner}</div>
          )}
          {d.reviewAt && (
            <div style={{ fontSize: 11, color: 'var(--text-subtle)' }}>Review by: {d.reviewAt}</div>
          )}
          {d.rejectedScenarioIds.length > 0 && (
            <div style={{ fontSize: 11, color: 'var(--text-subtle)', marginTop: 2 }}>
              Rejected:{' '}
              {d.rejectedScenarioIds
                .map((id) => otherScenarios.find((s) => s.id === id)?.name ?? id)
                .join(', ')}
            </div>
          )}
          {d.expectedSignals.length > 0 && (
            <div style={{ fontSize: 11, color: 'var(--text-subtle)', marginTop: 2 }}>
              Expected: {d.expectedSignals.join('; ')}
            </div>
          )}
          {d.stopConditions.length > 0 && (
            <div style={{ fontSize: 11, color: 'var(--text-subtle)', marginTop: 2 }}>
              Stop if: {d.stopConditions.join('; ')}
            </div>
          )}
          {d.supersedesId && (
            <div style={{ fontSize: 10, color: 'var(--text-subtle)', marginTop: 2 }}>
              Supersedes an earlier decision
            </div>
          )}
        </article>
      ))}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            style={{ ...secondaryBtn, display: 'flex', alignItems: 'center', gap: 4 }}
          >
            <Plus size={12} /> Record decision
          </button>
        )}
        <button
          onClick={exportPacket}
          style={{ ...secondaryBtn, display: 'flex', alignItems: 'center', gap: 4 }}
        >
          <Download size={12} /> Export decision packet
        </button>
      </div>
      {showForm && (
        <div
          style={{
            padding: 12,
            borderRadius: 8,
            border: '1px solid var(--primary)',
            background: 'var(--bg-elevated)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div>
            <label htmlFor="decision-rationale" style={labelStyle}>
              Rationale (required)
            </label>
            <textarea
              id="decision-rationale"
              value={rationale}
              onChange={(e) => setRationale(e.target.value)}
              rows={3}
              placeholder="Why this scenario? What evidence supports it?"
              style={{ ...inputStyle, height: 'auto', resize: 'vertical', padding: '7px 9px' }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <label htmlFor="decision-owner" style={labelStyle}>
                Owner
              </label>
              <input
                id="decision-owner"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="Who is accountable?"
                style={inputStyle}
              />
            </div>
            <div>
              <label htmlFor="decision-review" style={labelStyle}>
                Review date
              </label>
              <input
                id="decision-review"
                type="date"
                value={reviewAt}
                onChange={(e) => setReviewAt(e.target.value)}
                style={inputStyle}
              />
            </div>
          </div>
          <div>
            <label htmlFor="decision-signals" style={labelStyle}>
              Expected signals (one per line)
            </label>
            <textarea
              id="decision-signals"
              value={expectedSignals}
              onChange={(e) => setExpectedSignals(e.target.value)}
              rows={2}
              placeholder="What would show this is working?"
              style={{ ...inputStyle, height: 'auto', padding: '7px 9px' }}
            />
          </div>
          <div>
            <label htmlFor="decision-stop" style={labelStyle}>
              Stop conditions (one per line)
            </label>
            <textarea
              id="decision-stop"
              value={stopConditions}
              onChange={(e) => setStopConditions(e.target.value)}
              rows={2}
              placeholder="What would make us reverse?"
              style={{ ...inputStyle, height: 'auto', padding: '7px 9px' }}
            />
          </div>
          {otherScenarios.length > 0 && (
            <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
              <legend style={labelStyle}>Rejected alternatives</legend>
              {otherScenarios.map((o) => (
                <label
                  key={o.id}
                  style={{ display: 'flex', gap: 6, fontSize: 12, color: 'var(--text)' }}
                >
                  <input
                    type="checkbox"
                    checked={rejected.includes(o.id)}
                    onChange={(e) =>
                      setRejected((prev) =>
                        e.target.checked ? [...prev, o.id] : prev.filter((x) => x !== o.id),
                      )
                    }
                  />
                  {o.name}
                </label>
              ))}
            </fieldset>
          )}
          {thisDecisions.length > 0 && (
            <div>
              <label htmlFor="decision-supersedes" style={labelStyle}>
                Supersedes
              </label>
              <select
                id="decision-supersedes"
                value={supersedesId}
                onChange={(e) => setSupersedesId(e.target.value)}
                style={inputStyle}
              >
                <option value="">Nothing — a new decision</option>
                {thisDecisions
                  .filter((d) => !supersededIds.has(d.id))
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {new Date(d.decidedAt).toLocaleDateString()} — {d.rationale.slice(0, 40)}
                    </option>
                  ))}
              </select>
            </div>
          )}
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={() => setShowForm(false)} style={secondaryBtn}>
              Cancel
            </button>
            <button
              onClick={handleCreate}
              disabled={!rationale.trim()}
              style={{ ...primaryBtn, opacity: rationale.trim() ? 1 : 0.5 }}
            >
              Save decision (cannot be edited)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Delta overview (right panel) — SIM-02 side-by-side / overlay + delta list
// ---------------------------------------------------------------------------

function DeltaOverview({
  map,
  baselineSource,
  scenario,
  findings,
}: {
  map: WardleyMap;
  baselineSource: 'snapshot' | 'version' | 'current';
  scenario: Scenario;
  findings: ReturnType<typeof allFindings>;
}) {
  const [view, setView] = React.useState<'side-by-side' | 'overlay'>('side-by-side');
  const scenarioMap = React.useMemo(
    () => applyScenarioChanges(map, scenario.changes),
    [map, scenario.changes],
  );
  // Both SVGs come from the escaping renderer, so inserting them is safe
  const baselineSvg = React.useMemo(() => renderMapSVG(map, { includeTitle: false }), [map]);
  const scenarioSvg = React.useMemo(
    () => renderMapSVG(scenarioMap, { includeTitle: false }),
    [scenarioMap],
  );
  const overlaySvg = React.useMemo(
    () => renderMapSVG(scenarioMap, { includeTitle: false, ghost: map }),
    [scenarioMap, map],
  );

  return (
    <div style={{ maxWidth: 1100 }}>
      <h2 style={{ fontSize: 17, fontWeight: 650, color: 'var(--text)', margin: '0 0 6px' }}>
        {scenario.name}
      </h2>
      {scenario.description && (
        <p
          style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 16px', lineHeight: 1.5 }}
        >
          {scenario.description}
        </p>
      )}

      <div
        style={{
          padding: '8px 12px',
          borderRadius: 6,
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
          fontSize: 12,
          color: 'var(--text-subtle)',
          marginBottom: 12,
        }}
      >
        Baseline: “{map.title}” · revision {scenario.baselineRevision} · branched{' '}
        {new Date(scenario.createdAt).toLocaleDateString()}
        {baselineSource === 'snapshot' && ' · fixed snapshot'}
      </div>
      {baselineSource === 'current' && (
        <div
          role="note"
          style={{
            padding: '8px 12px',
            borderRadius: 6,
            border: '1px solid var(--warning)',
            background: 'var(--warning-soft)',
            fontSize: 12,
            color: 'var(--text)',
            marginBottom: 12,
          }}
        >
          This scenario was created before baselines were stored, and no saved version matches its
          revision, so it is compared with the current map.
        </div>
      )}
      <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 16px' }}>
        Results are conditional consequences of the stated assumptions, not predictions.
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 8,
          marginBottom: 20,
        }}
      >
        <StatTile label="Changes" value={scenario.changes.length} />
        <StatTile label="Assumptions" value={scenario.assumptions.length} />
        <StatTile label="Consequences" value={scenario.consequences.length} />
      </div>

      {/* Visual comparison */}
      <section aria-labelledby="comparison-heading" style={{ marginBottom: 24 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 8,
            flexWrap: 'wrap',
          }}
        >
          <h3
            id="comparison-heading"
            style={{ fontSize: 13, fontWeight: 650, color: 'var(--text)', margin: 0, flex: 1 }}
          >
            Comparison
          </h3>
          {(['side-by-side', 'overlay'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              aria-pressed={view === v}
              style={{
                ...secondaryBtn,
                border: `1px solid ${view === v ? 'var(--primary)' : 'var(--border)'}`,
                color: view === v ? 'var(--primary)' : 'var(--text-muted)',
                background: view === v ? 'var(--primary-soft)' : 'none',
              }}
            >
              {v === 'side-by-side' ? 'Side by side' : 'Overlay'}
            </button>
          ))}
        </div>
        {view === 'side-by-side' ? (
          <div className="scenario-compare">
            <figure style={figureStyle}>
              <figcaption style={captionStyle}>Baseline</figcaption>
              <div
                role="img"
                aria-label={`Baseline map: ${map.title}`}
                dangerouslySetInnerHTML={{ __html: baselineSvg }}
                style={svgBox}
              />
            </figure>
            <figure style={figureStyle}>
              <figcaption style={captionStyle}>Scenario: {scenario.name}</figcaption>
              <div
                role="img"
                aria-label={`Scenario map: ${scenario.name}`}
                dangerouslySetInnerHTML={{ __html: scenarioSvg }}
                style={svgBox}
              />
            </figure>
          </div>
        ) : (
          <figure style={figureStyle}>
            <figcaption style={captionStyle}>
              Scenario over baseline — dashed outlines show where moved components were; added and
              removed ones are labelled
            </figcaption>
            <div
              role="img"
              aria-label="Scenario overlaid on baseline"
              dangerouslySetInnerHTML={{ __html: overlaySvg }}
              style={svgBox}
            />
          </figure>
        )}
      </section>

      {/* Rule findings */}
      {findings.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 13, fontWeight: 650, color: 'var(--text)', margin: '0 0 8px' }}>
            Rule findings
          </h3>
          {findings.map((f, i) => (
            <div
              key={i}
              style={{
                marginBottom: 8,
                padding: '8px 10px',
                borderRadius: 6,
                border: `1px solid ${f.severity === 'error' ? 'var(--error)' : f.severity === 'warning' ? 'var(--warning)' : 'var(--border)'}`,
                background:
                  f.severity === 'error'
                    ? 'var(--error-soft)'
                    : f.severity === 'warning'
                      ? 'var(--warning-soft)'
                      : 'var(--info-soft)',
              }}
            >
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 3 }}>
                {f.severity === 'error' ? (
                  <AlertCircle size={13} color="var(--error)" aria-hidden="true" />
                ) : f.severity === 'warning' ? (
                  <AlertTriangle size={13} color="var(--warning)" aria-hidden="true" />
                ) : (
                  <Info size={13} color="var(--info)" aria-hidden="true" />
                )}
                <span style={{ fontSize: 12, fontWeight: 650, color: 'var(--text)' }}>
                  <span style={{ textTransform: 'capitalize' }}>{f.severity}</span>: {f.title}
                </span>
                <span style={{ fontSize: 10, color: 'var(--text-subtle)', marginLeft: 'auto' }}>
                  {f.ruleId} v{f.ruleVersion}
                </span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 3px' }}>
                {f.explanation}
              </p>
              <p
                style={{
                  fontSize: 11,
                  color: 'var(--text-subtle)',
                  margin: 0,
                  fontStyle: 'italic',
                }}
              >
                Limitation: {f.limitations}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Full delta list — readable without colour */}
      {scenario.changes.length > 0 ? (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <caption
              style={{
                textAlign: 'left',
                fontSize: 13,
                fontWeight: 650,
                color: 'var(--text)',
                padding: '0 0 8px',
              }}
            >
              All changes ({scenario.changes.length})
            </caption>
            <thead>
              <tr style={{ background: 'var(--bg-elevated)' }}>
                <th scope="col" style={thStyle}>
                  <span style={visuallyHidden}>Kind</span>
                </th>
                <th scope="col" style={thStyle}>
                  Change
                </th>
                <th scope="col" style={thStyle}>
                  Detail
                </th>
                <th scope="col" style={thStyle}>
                  Rationale
                </th>
              </tr>
            </thead>
            <tbody>
              {scenario.changes.map((change, i) => {
                const s = summarizeChange(change, map);
                return (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td
                      style={{
                        ...tdStyle,
                        textAlign: 'center',
                        fontSize: 16,
                        fontFamily: 'monospace',
                      }}
                      aria-hidden="true"
                    >
                      {s.icon}
                    </td>
                    <td style={{ ...tdStyle, fontWeight: 550 }}>{s.label}</td>
                    <td style={tdStyle}>{s.detail}</td>
                    <td style={{ ...tdStyle, color: 'var(--text-muted)', fontStyle: 'italic' }}>
                      {s.rationale || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          style={{
            textAlign: 'center',
            padding: '32px 16px',
            border: '2px dashed var(--border)',
            borderRadius: 10,
          }}
        >
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
            No changes yet. Add changes in the Changes tab to build this scenario.
          </p>
        </div>
      )}
    </div>
  );
}

const figureStyle: React.CSSProperties = {
  margin: 0,
  border: '1px solid var(--border)',
  borderRadius: 6,
  overflow: 'hidden',
  minWidth: 0,
};
const captionStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--text-muted)',
  padding: '6px 8px',
  borderBottom: '1px solid var(--border)',
  background: 'var(--bg-elevated)',
};
const svgBox: React.CSSProperties = { lineHeight: 0 };
const visuallyHidden: React.CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0,0,0,0)',
  whiteSpace: 'nowrap',
};

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function ConfidencePip({ confidence }: { confidence: Confidence }) {
  const color =
    confidence === 'high'
      ? 'var(--success)'
      : confidence === 'medium'
        ? 'var(--warning)'
        : 'var(--error)';
  return (
    <span
      style={{
        fontSize: 10,
        fontWeight: 650,
        color,
        textTransform: 'uppercase',
        letterSpacing: '0.04em',
        background: `${color}22`,
        padding: '1px 5px',
        borderRadius: 4,
      }}
    >
      {confidence}
    </span>
  );
}

function RulesBadge({ count, kind }: { count: number; kind: 'error' | 'warning' }) {
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 650,
        borderRadius: 999,
        padding: '2px 7px',
        background: kind === 'error' ? 'var(--error-soft)' : 'var(--warning-soft)',
        color: kind === 'error' ? 'var(--error)' : 'var(--warning)',
        display: 'flex',
        alignItems: 'center',
        gap: 4,
      }}
    >
      {kind === 'error' ? <AlertCircle size={11} /> : <AlertTriangle size={11} />} {count}
    </span>
  );
}

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <div
      style={{
        padding: '8px 10px',
        borderRadius: 6,
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <span style={{ fontSize: 11, color: 'var(--text-subtle)' }}>{label}</span>
      <span
        style={{
          fontSize: 22,
          fontWeight: 700,
          color: 'var(--text)',
          letterSpacing: '-0.02em',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </span>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  height: 32,
  padding: '0 9px',
  borderRadius: 6,
  border: '1px solid var(--border)',
  background: 'var(--bg)',
  color: 'var(--text)',
  fontSize: 12,
  width: '100%',
  outline: 'none',
  fontFamily: 'inherit',
};
const labelStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  color: 'var(--text-muted)',
  display: 'block',
  marginBottom: 3,
};
const primaryBtn: React.CSSProperties = {
  height: 30,
  padding: '0 12px',
  borderRadius: 6,
  background: 'var(--primary)',
  color: 'var(--text-on-primary)',
  border: 'none',
  cursor: 'pointer',
  fontSize: 12,
  fontWeight: 550,
};
const secondaryBtn: React.CSSProperties = {
  height: 30,
  padding: '0 12px',
  borderRadius: 6,
  background: 'none',
  color: 'var(--text-muted)',
  border: '1px solid var(--border)',
  cursor: 'pointer',
  fontSize: 12,
};
const thStyle: React.CSSProperties = {
  padding: '6px 8px',
  textAlign: 'left',
  fontSize: 11,
  fontWeight: 650,
  color: 'var(--text-subtle)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  borderBottom: '1px solid var(--border)',
};
const tdStyle: React.CSSProperties = {
  padding: '6px 8px',
  fontSize: 12,
  color: 'var(--text)',
  verticalAlign: 'top',
};
