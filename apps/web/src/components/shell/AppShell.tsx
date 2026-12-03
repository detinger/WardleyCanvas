import * as React from 'react';
import { Outlet } from 'react-router-dom';
import NavSidebar from './NavSidebar';

const SIDEBAR_KEY = 'wardleyStudio.sidebarExpanded';

export default function AppShell() {
  // Restore sidebar state
  const [expanded, setExpanded] = React.useState(() => {
    const saved = localStorage.getItem(SIDEBAR_KEY);
    return saved !== null ? saved === 'true' : true;
  });

  const handleToggle = React.useCallback(() => {
    setExpanded((v) => {
      const next = !v;
      localStorage.setItem(SIDEBAR_KEY, String(next));
      return next;
    });
  }, []);

  return (
    <div
      className="app-shell"
      style={{
        display: 'flex',
        height: '100vh',
        overflow: 'hidden',
        background: 'var(--bg)',
      }}
    >
      <NavSidebar expanded={expanded} onToggle={handleToggle} />
      <div
        id="main-content"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          minWidth: 0,
        }}
      >
        <Outlet />
      </div>
    </div>
  );
}
