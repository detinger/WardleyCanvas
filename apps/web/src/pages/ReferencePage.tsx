// /reference — Wardley concepts, notation and the climate, doctrine and
// gameplay catalogs, with attribution.

import {
  BookMarked,
  CloudSun,
  Compass,
  Map as MapIcon,
  Shapes,
  Swords,
  TrendingUp,
} from 'lucide-react';
import PageLayout from '@/components/shell/PageLayout';
import { CLIMATE_CATALOG, CLIMATE_CATEGORIES } from '@wardley-canvas/core/analysis/climate-catalog';
import { DOCTRINE_CATALOG, DOCTRINE_PHASES } from '@wardley-canvas/core/analysis/doctrine-catalog';
import {
  GAMEPLAY_CATALOG,
  GAMEPLAY_CATEGORIES,
} from '@wardley-canvas/core/analysis/gameplay-catalog';
import { WARDLEY_CATALOG_PROVENANCE } from '@wardley-canvas/core/analysis/catalog-meta';
import { DEFAULT_EVOLUTION_LABELS } from '@wardley-canvas/core/domain/types';
import { MapPreview } from '@/components/map/MapPreview';
import {
  ANATOMY_SKETCH,
  CLIMATE_SKETCHES,
  GAMEPLAY_SKETCHES,
  NOTATION_SKETCHES,
  STAGE_SKETCH,
} from '@/features/reference/illustrations';
import { ReferenceNav, type ReferenceSection } from '@/features/reference/ReferenceNav';
import '@/features/reference/reference.css';

const NOTATION: [string, string, string][] = [
  [
    'Anchor',
    'anchor User [0.95, 0.5]',
    'Who has the need. Sits at the top of the map, at high visibility.',
  ],
  [
    'Component',
    'component Tea [0.6, 0.8]',
    'Something in the value chain. Coordinates are [visibility, evolution], both 0–1.',
  ],
  [
    'Dependency',
    'Tea Cup->Tea',
    '“A depends on B”: A needs B in order to work. Drawn as a plain line — read the direction from position: the higher, more visible component needs the one below it.',
  ],
  [
    'Flow',
    'Shop+>Payments',
    "Something that moves between components, such as money or data. Optional label: Shop+'money'>Payments.",
  ],
  [
    'Evolve',
    'evolve Kettle 0.7 as Electric Kettle',
    'An expected or proposed movement towards commodity. A direction, not a date.',
  ],
  [
    'Inertia',
    'inertia Kettle',
    'Resistance to change, such as sunk investment or skills. Drawn as a barrier bar on the component’s evolving edge.',
  ],
  [
    'Sourcing',
    'build Kettle / buy Tea / outsource Power',
    'How a component is obtained. Shown as a shade: build is light, buy mid-grey, outsource dark.',
  ],
  [
    'Pipeline',
    'pipeline Kettle [0.3, 0.7]',
    'A family of related components spanning a range of evolution, drawn as a box beneath the parent.',
  ],
  [
    'Market',
    'market Tea Market [0.5, 0.7]',
    'Many competing providers of a thing, drawn as three linked nodes.',
  ],
  [
    'Ecosystem',
    'ecosystem Partner Ecosystem [0.5, 0.55]',
    'An open set of contributors building around you, drawn as a hatched ring.',
  ],
  [
    'Submap',
    'submap Supply Chain [0.5, 0.6]',
    'A component that is itself described by another map, drawn as a square.',
  ],
  [
    'Note / annotation',
    'annotation 1 [0.5, 0.5] Why this matters',
    'Observations written directly on the map.',
  ],
];

const STAGES: [string, string][] = [
  [
    DEFAULT_EVOLUTION_LABELS[0],
    'New, rare, poorly understood and changing fast. Exploration and experimentation fit best.',
  ],
  [
    DEFAULT_EVOLUTION_LABELS[1],
    'Built by a few for their own use; learning is still high and every implementation differs.',
  ],
  [
    DEFAULT_EVOLUTION_LABELS[2],
    'Bought from vendors who compete on features; increasingly well understood.',
  ],
  [
    DEFAULT_EVOLUTION_LABELS[3],
    'Standardised, widespread and stable; competition is on cost and reliability.',
  ],
];

const ANATOMY_LEGEND: [string, string][] = [
  ['Anchor (diamond):', 'who has the need, at the top.'],
  ['Lines:', 'dependencies — what each thing needs to work.'],
  ['Up–down:', 'visibility to the user, from visible to invisible.'],
  ['Left–right:', 'evolution, from genesis to commodity.'],
  ['Dashed arrow:', 'an expected movement (the kettle becoming electric).'],
  ['Barrier bar:', 'inertia — resistance to that movement.'],
];

const SECTIONS: ReferenceSection[] = [
  { id: 'anatomy', label: 'Anatomy of a map', icon: MapIcon },
  { id: 'notation', label: 'Notation', icon: Shapes },
  { id: 'evolution', label: 'Evolution stages', icon: TrendingUp },
  { id: 'climate', label: 'Climatic patterns', icon: CloudSun, count: CLIMATE_CATALOG.length },
  { id: 'doctrine', label: 'Doctrine', icon: Compass, count: DOCTRINE_CATALOG.length },
  { id: 'gameplay', label: 'Gameplay', icon: Swords, count: GAMEPLAY_CATALOG.length },
  { id: 'attribution', label: 'Sources and licence', icon: BookMarked },
];

export default function ReferencePage() {
  return (
    <PageLayout
      eyebrow="Learn"
      title="Reference"
      intro="Every idea with a small example map. Open a card for the detail."
    >
      <div className="reference">
        <ReferenceNav sections={SECTIONS} />
        <article className="reference__article">
          <section id="anatomy" aria-labelledby="anatomy-h">
            <h2 id="anatomy-h">Anatomy of a map</h2>
            <div className="ref-anatomy">
              <figure className="ref-figure">
                <MapPreview
                  source={ANATOMY_SKETCH}
                  stageLabels
                  highlight={['Customer']}
                  title="Example map: a tea shop customer and the value chain beneath them"
                />
              </figure>
              <ol className="ref-legend">
                {ANATOMY_LEGEND.map(([term, text]) => (
                  <li key={term}>
                    <strong>{term}</strong> {text}
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section id="notation" aria-labelledby="notation-h">
            <h2 id="notation-h">Notation</h2>
            <ul className="ref-grid">
              {NOTATION.map(([name, code, meaning]) => {
                const sketch = NOTATION_SKETCHES[name];
                return (
                  <li key={name} className="ref-card">
                    {sketch && (
                      <MapPreview source={sketch.source} highlight={sketch.highlight} compact />
                    )}
                    <h3>{name}</h3>
                    <code>{code}</code>
                    <p>{meaning}</p>
                  </li>
                );
              })}
            </ul>
          </section>

          <section id="evolution" aria-labelledby="evolution-h">
            <h2 id="evolution-h">Evolution stages</h2>
            <figure className="ref-figure">
              <MapPreview
                source={STAGE_SKETCH}
                stageLabels
                title="One example component in each evolution stage, from genesis to commodity"
              />
            </figure>
            <ol className="ref-stages">
              {STAGES.map(([stage, text], i) => (
                <li key={stage} data-stage={i}>
                  <strong>{stage}</strong>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
          </section>

          <section id="climate" aria-labelledby="climate-h">
            <h2 id="climate-h">Climatic patterns</h2>
            <p>External forces that affect every player. Use them as questions to ask of a map.</p>
            {CLIMATE_CATEGORIES.map((cat) => (
              <div key={cat}>
                <h3 style={{ textTransform: 'capitalize' }}>{cat}</h3>
                <ul className="ref-grid">
                  {CLIMATE_CATALOG.filter((e) => e.category === cat).map((e) => {
                    const sketch = CLIMATE_SKETCHES[e.id];
                    return (
                      <li key={e.id} className="ref-card">
                        {sketch && (
                          <MapPreview source={sketch.source} highlight={sketch.highlight} compact />
                        )}
                        <h4>
                          {e.shortTitle} <span className="ref-id">{e.id}</span>
                        </h4>
                        <p>{e.description}</p>
                        <details>
                          <summary>Questions to ask</summary>
                          <ul>
                            {e.assessmentPrompts.map((q) => (
                              <li key={q}>{q}</li>
                            ))}
                          </ul>
                        </details>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>

          <section id="doctrine" aria-labelledby="doctrine-h">
            <h2 id="doctrine-h">Doctrine</h2>
            <p>
              Generally useful operating principles, grouped in phases. Assess them honestly with
              evidence; they are not a score.
            </p>
            {DOCTRINE_PHASES.map((ph) => (
              <div key={ph.phase}>
                <h3>
                  <span className="ref-phase">{ph.phase}</span> {ph.label}
                </h3>
                <ul className="ref-grid ref-grid--text">
                  {DOCTRINE_CATALOG.filter((e) => e.phase === ph.phase).map((e) => (
                    <li key={e.id} className="ref-card">
                      <h4>
                        {e.shortTitle} <span className="ref-id">{e.category}</span>
                      </h4>
                      <p>{e.definition}</p>
                      <details>
                        <summary>Signals</summary>
                        <p className="ref-label">In practice when</p>
                        <ul>
                          {e.observableSignals.map((x) => (
                            <li key={x}>{x}</li>
                          ))}
                        </ul>
                        <p className="ref-label">Absent when</p>
                        <ul>
                          {e.counterSignals.map((x) => (
                            <li key={x}>{x}</li>
                          ))}
                        </ul>
                      </details>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          <section id="gameplay" aria-labelledby="gameplay-h">
            <h2 id="gameplay-h">Gameplay</h2>
            <p>
              Context-specific moves. On a map they are hypotheses that need rationale, signals,
              stop conditions, risks and a deliberate ethical and legal review — never instructions.
            </p>
            {GAMEPLAY_CATEGORIES.map((cat) => {
              const entries = GAMEPLAY_CATALOG.filter((e) => e.category === cat.id);
              if (entries.length === 0) return null;
              return (
                <div key={cat.id}>
                  <h3>{cat.label}</h3>
                  <ul className="ref-grid">
                    {entries.map((e) => {
                      const sketch = GAMEPLAY_SKETCHES[e.id];
                      return (
                        <li key={e.id} className="ref-card">
                          {sketch && (
                            <MapPreview
                              source={sketch.source}
                              highlight={sketch.highlight}
                              compact
                            />
                          )}
                          <h4>
                            {e.shortTitle} <span className="ref-id">{e.id}</span>
                          </h4>
                          <p>{e.description}</p>
                          <p>
                            <strong>Intended effect:</strong> {e.intendedEffect}
                          </p>
                          {e.caution && (
                            <p role="note" className="ref-caution">
                              <strong>Caution:</strong> {e.caution}
                            </p>
                          )}
                          <details>
                            <summary>Prerequisites, risks and review</summary>
                            <p className="ref-label">Prerequisites</p>
                            <ul>
                              {e.prerequisites.map((x) => (
                                <li key={x}>{x}</li>
                              ))}
                            </ul>
                            <p className="ref-label">Risks</p>
                            <ul>
                              {e.risks.map((x) => (
                                <li key={x}>{x}</li>
                              ))}
                            </ul>
                            <p className="ref-label">Counterplays</p>
                            <ul>
                              {e.counterplays.map((x) => (
                                <li key={x}>{x}</li>
                              ))}
                            </ul>
                            <p className="ref-label">Ethical and legal review</p>
                            <ul>
                              {e.ethicalReviewPrompts.map((x) => (
                                <li key={x}>{x}</li>
                              ))}
                            </ul>
                          </details>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </section>

          <section id="attribution" aria-labelledby="attribution-h">
            <h2 id="attribution-h">Sources and licence</h2>
            <p>
              Catalog definitions are adapted and rewritten from{' '}
              <a
                href={WARDLEY_CATALOG_PROVENANCE.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Wardley Maps
              </a>{' '}
              by Simon Wardley, licensed{' '}
              <a
                href="https://creativecommons.org/licenses/by-sa/4.0/"
                target="_blank"
                rel="noopener noreferrer"
              >
                CC BY-SA 4.0
              </a>
              . These adaptations are shared under the same licence. This product is not affiliated
              with or endorsed by Simon Wardley. The maps-as-code syntax follows{' '}
              <a
                href="https://docs.onlinewardleymaps.com/"
                target="_blank"
                rel="noopener noreferrer"
              >
                OnlineWardleyMaps
              </a>
              .
            </p>
            <p className="ref-id">
              Catalog provenance reviewed {WARDLEY_CATALOG_PROVENANCE.lastReviewed}. See the
              repository notice for third-party software licences.
            </p>
          </section>
        </article>
      </div>
    </PageLayout>
  );
}
