import { Link, useLocation } from 'react-router-dom';
import * as React from 'react';

import { useTheme, NEXT_PREFERENCE } from '@/hooks/use-theme';
import {
  Home,
  Map,
  GraduationCap,
  Trophy,
  BookOpen,
  Moon,
  Sun,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  disabled?: boolean;
  /** Other paths this item is current for (the editor lives under /maps/:id). */
  alsoFor?: string[];
}

interface NavGroup {
  groupLabel: string;
  items: NavItem[];
}

// ---------------------------------------------------------------------------
// Nav structure — Section 3.1
// ---------------------------------------------------------------------------

const NAV_GROUPS: NavGroup[] = [
  {
    // Home stands on its own above the groups
    groupLabel: '',
    items: [{ label: 'Home', href: '/', icon: <Home size={18} /> }],
  },
  {
    groupLabel: 'Learn',
    items: [
      { label: 'Learning Path', href: '/learn', icon: <GraduationCap size={18} /> },
      { label: 'Challenges', href: '/learn/challenges', icon: <Trophy size={18} /> },
      { label: 'Reference', href: '/reference', icon: <BookOpen size={18} /> },
    ],
  },
  {
    groupLabel: 'Workspace',
    items: [{ label: 'Maps editor', href: '/editor', icon: <Map size={18} />, alsoFor: ['/maps'] }],
  },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface NavSidebarProps {
  expanded: boolean;
  onToggle: () => void;
}

export default function NavSidebar({ expanded, onToggle }: NavSidebarProps) {
  const pathname = useLocation().pathname;
  const { theme, preference, toggle: toggleTheme } = useTheme();

  // Only the most specific matching item is current (e.g. Challenges, not also Learning Path)
  const pathOf = (href: string) => href.split(/[?#]/)[0] ?? href;
  const matches = (href: string) => {
    const p = pathOf(href);
    return p === '/' ? pathname === '/' : pathname === p || pathname.startsWith(`${p}/`);
  };
  const bestMatch = NAV_GROUPS.flatMap((g) => g.items)
    .filter((i) => !i.disabled && [i.href, ...(i.alsoFor ?? [])].some(matches))
    .sort((a, b) => pathOf(b.href).length - pathOf(a.href).length)[0]?.href;
  const isActive = (href: string) => href === bestMatch;

  return (
    <aside
      aria-label="Main navigation"
      className="nav-sidebar"
      style={{
        width: expanded ? 232 : 64,
        flexShrink: 0,
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 120ms ease',
        overflow: 'hidden',
      }}
    >
      {/* Brand row */}
      <div
        className="nav-sidebar__brand"
        style={{
          height: 56,
          display: 'flex',
          alignItems: 'center',
          padding: expanded ? '0 16px' : '0',
          justifyContent: expanded ? 'flex-start' : 'center',
          borderBottom: '1px solid var(--border)',
          flexShrink: 0,
        }}
      >
        {expanded && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <WardleyMark />
            <span
              style={{
                fontSize: 14,
                fontWeight: 650,
                color: 'var(--text)',
                letterSpacing: '-0.01em',
              }}
            >
              Wardley Canvas
            </span>
          </div>
        )}
        {!expanded && <WardleyMark />}
      </div>

      {/* Nav groups */}
      <nav
        className="nav-sidebar__nav"
        style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '8px 0' }}
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.groupLabel} className="nav-sidebar__group" style={{ marginBottom: 4 }}>
            {expanded && group.groupLabel && (
              <div
                className="text-nav-group"
                style={{
                  padding: '8px 16px 4px',
                  color: 'var(--text-subtle)',
                }}
              >
                {group.groupLabel}
              </div>
            )}
            {group.items.map((item) => {
              const active = isActive(item.href);
              return <NavLink key={item.label} item={item} active={active} expanded={expanded} />;
            })}
          </div>
        ))}
      </nav>

      {/* Bottom bar: theme (cycles system → light → dark) and collapse, both icon buttons */}
      <div
        className="nav-sidebar__utils"
        style={{
          borderTop: '1px solid var(--border)',
          padding: 8,
          display: 'flex',
          flexDirection: expanded ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: expanded ? 'space-between' : 'center',
          gap: 6,
        }}
      >
        <button
          type="button"
          className="nav-icon-btn"
          onClick={toggleTheme}
          aria-label={`Theme: ${preference === 'system' ? `system (${theme})` : preference}. Switch to ${NEXT_PREFERENCE[preference]}`}
          title={`Theme: ${preference}`}
        >
          {preference === 'system' ? (
            <Monitor size={18} />
          ) : theme === 'dark' ? (
            <Moon size={18} />
          ) : (
            <Sun size={18} />
          )}
        </button>
        <button
          type="button"
          className="nav-icon-btn nav-sidebar__toggle"
          onClick={onToggle}
          aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          {expanded ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
        </button>
      </div>
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function NavLink({
  item,
  active,
  expanded,
}: {
  item: NavItem;
  active: boolean;
  expanded: boolean;
}) {
  const style: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: expanded ? '7px 12px 7px 16px' : '7px 0',
    justifyContent: expanded ? 'flex-start' : 'center',
    margin: '1px 4px',
    borderRadius: 6,
    fontSize: 14,
    fontWeight: active ? 550 : 400,
    color: active ? 'var(--primary)' : item.disabled ? 'var(--text-subtle)' : 'var(--text-muted)',
    background: active ? 'var(--primary-soft)' : 'none',
    textDecoration: 'none',
    cursor: item.disabled ? 'not-allowed' : 'pointer',
    opacity: item.disabled ? 0.5 : 1,
    border: 'none',
    width: expanded ? 'calc(100% - 8px)' : 'calc(100% - 8px)',
    transition: 'background 120ms',
  };

  if (item.disabled) {
    return (
      <div style={style} title={expanded ? undefined : item.label}>
        <span style={{ flexShrink: 0 }}>{item.icon}</span>
        {expanded && (
          <span
            className="nav-label"
            style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
          >
            {item.label}
          </span>
        )}
      </div>
    );
  }

  return (
    <Link
      to={item.href}
      style={style}
      aria-label={item.label}
      aria-current={active ? 'page' : undefined}
      title={expanded ? undefined : item.label}
    >
      <span style={{ flexShrink: 0 }}>{item.icon}</span>
      {expanded && (
        <span
          className="nav-label"
          style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
        >
          {item.label}
        </span>
      )}
    </Link>
  );
}

// ---------------------------------------------------------------------------
// Wardley logo mark — Section 3.1: value-chain line descending across 4 stages
// ---------------------------------------------------------------------------

function WardleyMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect width="32" height="32" rx="7" fill="var(--primary)" />
      <line x1="7" y1="6" x2="13" y2="15" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="7" y1="6" x2="23" y2="12" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
      <line
        x1="13"
        y1="15"
        x2="9"
        y2="26"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.75"
      />
      <line
        x1="13"
        y1="15"
        x2="26"
        y2="26"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.6"
      />
      <line
        x1="23"
        y1="12"
        x2="26"
        y2="26"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.75"
      />
      <circle cx="7" cy="6" r="3" fill="white" />
      <circle cx="13" cy="15" r="2.2" fill="white" opacity="0.9" />
      <circle cx="23" cy="12" r="2.2" fill="white" opacity="0.85" />
      <circle cx="9" cy="26" r="1.8" fill="white" opacity="0.6" />
      <circle cx="26" cy="26" r="1.8" fill="white" opacity="0.55" />
    </svg>
  );
}
