// "On this page" navigation for the Reference page: icon, label and count per section, with the
// section being read highlighted as the page scrolls. A sticky panel on wide screens, a sticky
// row of pills on narrow ones.

import * as React from 'react';
import { type LucideIcon } from 'lucide-react';

export interface ReferenceSection {
  id: string;
  label: string;
  icon: LucideIcon;
  count?: number;
}

/** The id of the section nearest the top of the viewport. */
function useActiveSection(ids: string[]): string {
  const [active, setActive] = React.useState(ids[0] ?? '');
  React.useEffect(() => {
    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.set(entry.target.id, entry.boundingClientRect.top);
          else visible.delete(entry.target.id);
        }
        // Of the sections crossing the reading band, the one highest on the page wins
        const first = ids.find((id) => visible.has(id));
        if (first) setActive(first);
      },
      // A band across the upper part of the viewport: a section is "being read" while it is there
      { rootMargin: '-15% 0px -60% 0px' },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

export function ReferenceNav({ sections }: { sections: ReferenceSection[] }) {
  const ids = React.useMemo(() => sections.map((s) => s.id), [sections]);
  const active = useActiveSection(ids);
  const [clicked, setClicked] = React.useState<string | null>(null);
  const current = clicked ?? active;

  // A click wins until the smooth scroll settles, so the highlight doesn't flicker through
  // every section on the way
  React.useEffect(() => {
    if (!clicked) return;
    const t = window.setTimeout(() => setClicked(null), 700);
    return () => window.clearTimeout(t);
  }, [clicked]);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    setClicked(id);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(null, '', `#${id}`);
    // Move focus with the reader, for keyboard and screen-reader users
    const heading = target.querySelector<HTMLElement>('h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  };

  return (
    <nav aria-label="On this page" className="ref-nav">
      <p className="ref-nav__title" aria-hidden="true">
        On this page
      </p>
      <ul className="ref-nav__list">
        {sections.map(({ id, label, icon: Icon, count }) => {
          const isCurrent = id === current;
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                className="ref-nav__link"
                aria-current={isCurrent ? 'location' : undefined}
                onClick={(e) => go(e, id)}
              >
                <Icon size={15} className="ref-nav__icon" aria-hidden="true" />
                <span className="ref-nav__label">{label}</span>
                {count !== undefined && <span className="ref-nav__count">{count}</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
