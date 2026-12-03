// LRN-02: Learning path — a visual overview. Every module and case study is a card showing its
// example map, so the path reads at a glance; the prose lives inside each module.

import { Link } from 'react-router-dom';
import * as React from 'react';
import { CheckCircle, Clock3, Download, Map as MapIcon, RotateCcw } from 'lucide-react';

import { CASE_STUDIES, FUNDAMENTAL_MODULES } from '@/learning/content';
import { loadProgress, resetAllProgress } from '@/learning/progress';
import { clearAllPracticeMaps } from '@/learning/practice';
import { type LearningModule, type ModuleProgress } from '@/learning/types';
import { MapPreview } from '@/components/map/MapPreview';
import './learn.css';

type Status = 'done' | 'started' | 'new';

export default function LearnPage() {
  const [progressMap, setProgressMap] = React.useState<Record<string, ModuleProgress>>(
    () => loadProgress().moduleProgress,
  );
  const statusOf = (id: string): Status =>
    progressMap[id]?.completedAt ? 'done' : progressMap[id]?.startedAt ? 'started' : 'new';

  const all = [...FUNDAMENTAL_MODULES, ...CASE_STUDIES];
  const doneCount = all.filter((m) => statusOf(m.id) === 'done').length;
  const completedCases = CASE_STUDIES.filter((m) => statusOf(m.id) === 'done').length;
  const next = all.find((m) => m.published && statusOf(m.id) !== 'done');

  return (
    <main id="main-content" className="learn">
      <header className="learn__header">
        <div>
          <p className="text-eyebrow">Learning path</p>
          <h1>Learn Wardley Mapping</h1>
        </div>
        <div className="learn-progress" aria-label={`${doneCount} of ${all.length} completed`}>
          <div className="learn-progress__bar" aria-hidden="true">
            <span style={{ width: `${(doneCount / all.length) * 100}%` }} />
          </div>
          <span className="learn-progress__text">
            {doneCount} / {all.length} done
          </span>
          {next && (
            <Link to={`/learn/${next.id}`} className="btn btn--primary">
              {doneCount === 0 ? 'Start' : 'Continue'}: {next.title}
            </Link>
          )}
        </div>
      </header>

      <section aria-labelledby="fundamentals-heading" className="learn-section">
        <h2 id="fundamentals-heading">
          <span className="learn-step" aria-hidden="true">
            1
          </span>{' '}
          Foundations
        </h2>
        <ol className="learn-grid">
          {FUNDAMENTAL_MODULES.map((mod) => (
            <ModuleTile
              key={mod.id}
              module={mod}
              status={statusOf(mod.id)}
              label={`Module ${mod.index}`}
            />
          ))}
        </ol>
      </section>

      <section aria-labelledby="case-studies-heading" className="learn-section">
        <div className="learn-section__bar">
          <h2 id="case-studies-heading">
            <span className="learn-step" aria-hidden="true">
              2
            </span>{' '}
            Six IT industry case studies
          </h2>
          <span
            role="status"
            className={`learn-chip${completedCases === CASE_STUDIES.length ? ' learn-chip--done' : ''}`}
          >
            {completedCases} of {CASE_STUDIES.length} completed
          </span>
        </div>
        <ol className="learn-grid">
          {CASE_STUDIES.map((mod) => (
            <ModuleTile
              key={mod.id}
              module={mod}
              status={statusOf(mod.id)}
              label={`Case study ${mod.caseStudy!.number}`}
            />
          ))}
        </ol>
      </section>

      <section aria-labelledby="own-heading" className="learn-section learn-own">
        <h2 id="own-heading">
          <span className="learn-step" aria-hidden="true">
            3
          </span>{' '}
          Map your own situation
        </h2>
        <Link to="/maps/new" className="btn">
          <MapIcon size={14} aria-hidden="true" /> Create your own map
        </Link>
      </section>

      <ProgressControls onReset={() => setProgressMap({})} />

      <p className="learn-attribution">
        Based on Simon Wardley&apos;s open work (CC BY-SA 4.0); not affiliated with or endorsed by
        him.{' '}
        <a href="https://medium.com/wardleymaps" target="_blank" rel="noopener noreferrer">
          Primary source
        </a>
      </p>
    </main>
  );
}

function ModuleTile({
  module: mod,
  status,
  label,
}: {
  module: LearningModule;
  status: Status;
  label: string;
}) {
  const example = mod.examples[0];
  const cs = mod.caseStudy;
  const body = (
    <>
      <div className="learn-tile__thumb">
        {example ? <MapPreview source={example.owmSource} labels={false} compact /> : null}
      </div>
      <span className="learn-tile__kicker">{label}</span>{' '}
      <h3 className="learn-tile__title">{mod.title}</h3>
      {/* After the title in reading order, drawn over the thumbnail */}
      {status === 'done' && (
        <span className="learn-tile__badge">
          <CheckCircle size={14} aria-hidden="true" /> Completed
        </span>
      )}
      {status === 'started' && (
        <span className="learn-tile__badge learn-tile__badge--started">In progress</span>
      )}
      {cs && ' '}
      {cs && (
        <span className="learn-tile__meta">
          <span
            className={`learn-tile__guidance learn-tile__guidance--${cs.guidance.toLowerCase()}`}
          >
            {cs.guidance}
          </span>{' '}
          <span className="learn-tile__time">
            <Clock3 size={11} aria-hidden="true" /> {cs.estimatedMinutes} min
          </span>
        </span>
      )}
    </>
  );
  return (
    <li className="learn-tile" data-status={status}>
      {mod.published ? (
        <Link
          to={`/learn/${mod.id}`}
          className="learn-tile__link"
          // The visible text in reading order, with a colon after "Module 1" / "Case study 1"
          aria-label={[
            `${label}:`,
            mod.title,
            status === 'done' ? 'Completed' : status === 'started' ? 'In progress' : '',
            cs ? `${cs.guidance} ${cs.estimatedMinutes} min` : '',
          ]
            .filter(Boolean)
            .join(' ')}
          title={mod.tagline}
        >
          {body}
        </Link>
      ) : (
        <div className="learn-tile__link learn-tile__link--locked" aria-disabled="true">
          {body}
          <span className="learn-tile__soon">Soon</span>
        </div>
      )}
    </li>
  );
}

// Section 9.3: progress can be exported or reset; it never touches map data
function ProgressControls({ onReset }: { onReset: () => void }) {
  const [confirming, setConfirming] = React.useState(false);
  const [status, setStatus] = React.useState('');

  const exportProgress = () => {
    const payload = { exportedAt: new Date().toISOString(), progress: loadProgress() };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wardley-learning-progress.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatus('Progress exported.');
  };

  const reset = () => {
    resetAllProgress();
    clearAllPracticeMaps();
    setConfirming(false);
    setStatus('Learning progress and practice maps were reset. Your maps were not changed.');
    onReset();
  };

  return (
    <section aria-label="Your progress" className="learn-controls">
      <button type="button" className="btn" onClick={exportProgress}>
        <Download size={14} aria-hidden="true" /> Export progress
      </button>
      {confirming ? (
        <>
          <span>Reset all modules and practice maps?</span>
          <button type="button" className="btn btn--danger" onClick={reset}>
            Yes, reset
          </button>
          <button type="button" className="btn" onClick={() => setConfirming(false)}>
            Cancel
          </button>
        </>
      ) : (
        <button type="button" className="btn" onClick={() => setConfirming(true)}>
          <RotateCcw size={14} aria-hidden="true" /> Reset progress…
        </button>
      )}
      <p role="status" className="learn-controls__status">
        {status}
      </p>
    </section>
  );
}
