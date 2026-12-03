// Module lesson page — explanation, example, challenge.

import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as React from 'react';

import { ArrowLeft, ChevronRight, BookOpen, Target, Lightbulb } from 'lucide-react';
import { getModule, ALL_MODULES } from '@/learning/content';
import { markModuleStarted, loadProgress } from '@/learning/progress';
import ChallengeRunner from '@/components/learning/ChallengeRunner';
import { markdownToHtml } from '@/learning/markdown';
import { sanitizeUrl } from '@wardley-canvas/core/parser/owm';

type Tab = 'learn' | 'challenge';

export default function ModulePage() {
  const { moduleId } = useParams() as { moduleId: string };
  const mod = getModule(moduleId);
  const [searchParams] = useSearchParams();
  // Deep link straight to a module's challenge: /learn/<id>?tab=challenge
  const deepLinkChallenge = searchParams.get('tab') === 'challenge';
  const [tab, setTab] = React.useState<Tab>(deepLinkChallenge ? 'challenge' : 'learn');
  // Re-apply the deep link when the route switches to another module without remounting
  const [tabModule, setTabModule] = React.useState(mod);
  if (tabModule !== mod) {
    setTabModule(mod);
    if (deepLinkChallenge) setTab('challenge');
  }
  const [, setProgress] = React.useState<ReturnType<typeof loadProgress>['moduleProgress']>(
    () => loadProgress().moduleProgress,
  );

  React.useEffect(() => {
    if (mod) markModuleStarted(mod.id);
  }, [mod]);

  if (!mod) {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 32,
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: 18, color: 'var(--text)', margin: '0 0 8px' }}>
            Module not found
          </h2>
          <Link to="/learn" style={{ color: 'var(--primary)', fontSize: 14 }}>
            Back to learning path
          </Link>
        </div>
      </div>
    );
  }

  if (!mod.published) {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 32,
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: 360 }}>
          <h2 style={{ fontSize: 18, color: 'var(--text)', margin: '0 0 8px' }}>{mod.title}</h2>
          <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: '0 0 20px' }}>
            This module is being prepared and will be available soon.
          </p>
          <Link to="/learn" style={{ color: 'var(--primary)', fontSize: 14 }}>
            ← Back to learning path
          </Link>
        </div>
      </div>
    );
  }

  const currentIndex = ALL_MODULES.findIndex((m) => m.id === moduleId);
  const next = currentIndex < ALL_MODULES.length - 1 ? ALL_MODULES[currentIndex + 1] : null;
  const prev = currentIndex > 0 ? ALL_MODULES[currentIndex - 1] : null;
  const sequenceLabel = mod.caseStudy
    ? `Case study ${mod.caseStudy.number} · ${mod.caseStudy.guidance}`
    : `Module ${mod.index}`;

  const refreshProgress = () => setProgress(loadProgress().moduleProgress);

  const navigation = (
    <nav aria-label="Modules" className="module-nav">
      {prev ? (
        <Link
          to={`/learn/${prev.id}`}
          style={{
            fontSize: 13,
            color: 'var(--text-muted)',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          ← {prev.title}
        </Link>
      ) : (
        <div />
      )}
      {next && next.published ? (
        <Link
          to={`/learn/${next.id}`}
          style={{
            fontSize: 13,
            color: 'var(--primary)',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          {next.title} <ChevronRight size={13} />
        </Link>
      ) : (
        <div />
      )}
    </nav>
  );

  return (
    <main
      id="main-content"
      className={tab === 'challenge' ? 'module-page module-page--challenge' : 'module-page'}
    >
      {/* Module header: one row — back link, position, title, tabs */}
      <header className="module-header">
        <Link to="/learn" className="module-header__back">
          <ArrowLeft size={13} aria-hidden="true" /> Learning path
        </Link>
        <span className="module-header__sep" aria-hidden="true">
          /
        </span>
        <span className="module-header__seq">{sequenceLabel}</span>
        <h1 className="module-header__title" title={mod.title}>
          {mod.title}
        </h1>
        <div className="module-header__tabs">
          {(['learn', 'challenge'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className="module-tab"
              aria-pressed={tab === t}
            >
              {t === 'learn' ? (
                <BookOpen size={14} aria-hidden="true" />
              ) : (
                <Target size={14} aria-hidden="true" />
              )}
              {t === 'learn' ? 'Learn' : 'Challenge'}
            </button>
          ))}
        </div>
      </header>

      {/* Content */}
      {tab === 'learn' ? (
        <div
          style={{
            padding: '24px 28px 48px',
            maxWidth: 800,
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          <p className="module-tagline">{mod.tagline}</p>
          <LearnTab module={mod} onStartChallenge={() => setTab('challenge')} />
          {navigation}
        </div>
      ) : (
        // Full width and height, like the map editor; the challenge itself is in the right pane
        <ChallengeRunner module={mod} onComplete={refreshProgress} footer={navigation} />
      )}
    </main>
  );
}

// ---------------------------------------------------------------------------
// Learn tab
// ---------------------------------------------------------------------------

function LearnTab({
  module: mod,
  onStartChallenge,
}: {
  module: ReturnType<typeof getModule> & {};
  onStartChallenge: () => void;
}) {
  return (
    <div>
      {/* Explanation */}
      <div
        className="prose-wardley"
        style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text)', marginBottom: 32 }}
        dangerouslySetInnerHTML={{ __html: markdownToHtml(mod.explanation) }}
      />

      {/* Examples */}
      {mod.examples.length > 0 && (
        <div style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: 17, fontWeight: 650, color: 'var(--text)', margin: '0 0 16px' }}>
            Example
          </h2>
          {mod.examples.map((ex) => (
            <ExampleCard key={ex.id} example={ex} />
          ))}
        </div>
      )}

      {/* Reference links */}
      {mod.conceptLinks.length > 0 && (
        <div style={{ marginBottom: 32 }}>
          <h3
            style={{
              fontSize: 13,
              fontWeight: 650,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              margin: '0 0 10px',
            }}
          >
            Further reading
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {mod.conceptLinks
              .filter((link) => link.url && sanitizeUrl(link.url))
              .map((link) => (
                <a
                  key={link.id}
                  href={sanitizeUrl(link.url!)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    fontSize: 13,
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Lightbulb size={12} />
                  {link.label}
                </a>
              ))}
          </div>
        </div>
      )}

      {/* Content governance + CC BY-SA attribution */}
      <p style={{ fontSize: 12, color: 'var(--text-subtle)', margin: '0 0 24px', lineHeight: 1.6 }}>
        Sources:{' '}
        {mod.meta.sources.map((src, i) => (
          <React.Fragment key={src.label}>
            {i > 0 && '; '}
            {src.url && sanitizeUrl(src.url) ? (
              <a
                href={sanitizeUrl(src.url)!}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--text-muted)' }}
              >
                {src.label}
              </a>
            ) : (
              src.label
            )}
          </React.Fragment>
        ))}
        . Licensed {mod.meta.license}. Version {mod.meta.version}, updated {mod.meta.lastReviewed}
        {mod.meta.reviewer ? `, reviewed by ${mod.meta.reviewer}` : ''}.
      </p>

      {/* CTA */}
      <div style={{ marginTop: 24 }}>
        <button
          onClick={onStartChallenge}
          style={{
            height: 40,
            padding: '0 20px',
            borderRadius: 8,
            background: 'var(--primary)',
            color: 'var(--text-on-primary)',
            border: 'none',
            cursor: 'pointer',
            fontSize: 14,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Target size={15} />
          Start challenge
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Example card with OWM source display
// ---------------------------------------------------------------------------

function ExampleCard({
  example,
}: {
  example: NonNullable<ReturnType<typeof getModule>>['examples'][0];
}) {
  return (
    <div
      style={{
        border: '1px solid var(--border)',
        borderRadius: 10,
        overflow: 'hidden',
        marginBottom: 16,
      }}
    >
      <div
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg-elevated)',
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginBottom: 4 }}>
          {example.title}
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{example.description}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <pre
          style={{
            margin: 0,
            padding: '12px 16px',
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            lineHeight: 1.6,
            background: 'var(--bg)',
            color: 'var(--text)',
            overflowX: 'auto',
            borderBottom: '1px solid var(--border)',
          }}
        >
          {example.owmSource}
        </pre>
        {example.annotations.length > 0 && (
          <div style={{ padding: '10px 16px', background: 'var(--bg-elevated)' }}>
            <ol
              style={{
                margin: 0,
                padding: '0 0 0 18px',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              {example.annotations.map((ann, i) => (
                <li key={i} style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {ann}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Minimal safe Markdown→HTML (headings, bold, tables, paragraphs only)
// ---------------------------------------------------------------------------
