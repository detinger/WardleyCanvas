// Home: the main links and every saved map ("Recent maps", newest first) as a visual card, with per-project delete and
// "Clear projects".

import { Link, useNavigate } from 'react-router-dom';
import * as React from 'react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  GraduationCap,
  Map as MapIcon,
  Plus,
  Trash2,
} from 'lucide-react';

import {
  createMap,
  deleteMap,
  loadAllMaps,
  renameMap,
  clearAllMaps,
} from '@/hooks/use-persistence';
import { RenameField } from '@/components/map/RenameField';
import { type WardleyMap } from '@wardley-canvas/core/domain/types';
import { MapPreview } from '@/components/map/MapPreview';
import './home.css';

export default function HomePage() {
  const navigate = useNavigate();
  // null until storage has been read (in an effect, so the first render matches every visit)
  const [maps, setMaps] = React.useState<WardleyMap[] | null>(null);
  const [confirmingClear, setConfirmingClear] = React.useState(false);
  const [status, setStatus] = React.useState('');

  const refresh = React.useCallback(() => setMaps(loadAllMaps()), []);
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads localStorage once on mount
    refresh();
  }, [refresh]);

  const newMap = () => {
    const map = createMap('Untitled Map');
    void navigate(`/maps/${map.id}`);
  };

  const removeOne = (map: WardleyMap) => {
    if (!confirm(`Delete "${map.title}"? This cannot be undone.`)) return;
    deleteMap(map.id);
    setStatus(`Deleted "${map.title}".`);
    refresh();
  };

  const rename = (map: WardleyMap, name: string) => {
    renameMap(map.id, name);
    setStatus(`Renamed to "${name}".`);
    refresh();
  };

  const clearAll = () => {
    clearAllMaps();
    setConfirmingClear(false);
    setStatus('All maps were deleted. Learning progress was kept.');
    refresh();
  };

  const latest = maps?.[0];

  return (
    <main id="main-content" className="home">
      <header className="home__header">
        <p className="text-eyebrow">Wardley Canvas</p>
        <h1>Home</h1>
      </header>

      <nav aria-label="Main links" className="home-links">
        <button type="button" className="home-link home-link--primary" onClick={newMap}>
          <Plus size={20} aria-hidden="true" />
          <span className="home-link__title">New map</span>
          <span className="home-link__hint">Start on a blank canvas</span>
        </button>
        <Link className="home-link" to={latest ? `/maps/${latest.id}` : '/editor'}>
          <MapIcon size={20} aria-hidden="true" />
          <span className="home-link__title">Maps editor</span>
          <span className="home-link__hint">
            {latest ? `Continue “${latest.title}”` : 'Open the canvas'}
          </span>
        </Link>
        <Link className="home-link" to="/learn">
          <GraduationCap size={20} aria-hidden="true" />
          <span className="home-link__title">Learning path</span>
          <span className="home-link__hint">Modules, case studies and challenges</span>
        </Link>
        <Link className="home-link" to="/reference">
          <BookOpen size={20} aria-hidden="true" />
          <span className="home-link__title">Reference</span>
          <span className="home-link__hint">Notation at a glance</span>
        </Link>
      </nav>

      <section aria-labelledby="projects-h" className="home-projects">
        <div className="home-projects__bar">
          <h2 id="projects-h">
            Recent maps
            {maps && maps.length > 0 ? <span className="home-count">{maps.length}</span> : null}
          </h2>
          {maps && maps.length > 0 && (
            <div className="home-projects__actions">
              {confirmingClear ? (
                <div role="group" aria-label="Confirm clearing projects" className="home-confirm">
                  <span>Delete all {maps.length} maps?</span>
                  <button type="button" className="btn btn--danger" onClick={clearAll}>
                    Yes, clear all
                  </button>
                  <button type="button" className="btn" onClick={() => setConfirmingClear(false)}>
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn--danger"
                  onClick={() => setConfirmingClear(true)}
                >
                  <Trash2 size={14} aria-hidden="true" /> Clear projects…
                </button>
              )}
            </div>
          )}
        </div>
        <p role="status" className="home-status">
          {status}
        </p>

        {maps && maps.length === 0 && (
          <div className="home-empty">
            <MapPreview source={EMPTY_STATE_SOURCE} title="An example Wardley map" />
            <div>
              <h3>No maps yet</h3>
              <p>Create a map to start exploring your value chain.</p>
              <button type="button" className="btn btn--primary" onClick={newMap}>
                <Plus size={14} aria-hidden="true" /> Create first map
              </button>
            </div>
          </div>
        )}

        {maps && maps.length > 0 && (
          <ul className="home-grid">
            {maps.map((m) => (
              <li key={m.id} className="project-card">
                <Link
                  to={`/maps/${m.id}`}
                  className="project-card__link"
                  aria-label={`Open ${m.title}`}
                >
                  <div className="project-card__thumb">
                    {m.elements.length > 0 ? (
                      <MapPreview map={m} labels={m.elements.length <= 10} compact="sm" />
                    ) : (
                      <span className="project-card__blank">Empty map</span>
                    )}
                  </div>
                </Link>
                <div className="project-card__footer">
                  <RenameField
                    className="project-card__title"
                    value={m.title}
                    onRename={(name) => rename(m, name)}
                  />
                  <button
                    type="button"
                    className="project-card__delete"
                    aria-label={`Delete ${m.title}`}
                    title="Delete map"
                    onClick={() => removeOne(m)}
                  >
                    <Trash2 size={14} />
                  </button>
                  <span className="project-card__meta">
                    <Clock size={11} aria-hidden="true" /> {formatRelative(m.updatedAt)} ·{' '}
                    {m.elements.length} elements
                  </span>
                </div>
              </li>
            ))}
            <li>
              <button type="button" className="project-card project-card--new" onClick={newMap}>
                <Plus size={22} aria-hidden="true" />
                New map
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </li>
          </ul>
        )}
      </section>
    </main>
  );
}

const EMPTY_STATE_SOURCE = `anchor Customer [0.95, 0.15]
component Cup of Tea [0.79, 0.61]
market Tea [0.63, 0.81]
component Hot Water [0.52, 0.80]
component Kettle [0.43, 0.35]
component Power [0.10, 0.70]
Customer->Cup of Tea
Cup of Tea->Tea
Cup of Tea->Hot Water
Hot Water->Kettle
Kettle->Power
evolve Kettle 0.62
inertia Kettle
build Cup of Tea
outsource Power`;

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  if (hr < 24) return `${hr}h ago`;
  if (day < 7) return `${day}d ago`;
  return new Date(iso).toLocaleDateString();
}
