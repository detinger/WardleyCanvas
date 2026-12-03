// /editor — "Maps editor" in the sidebar: straight to the canvas of the most recently edited map,
// or a new map when there is none.

import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { createMap, loadAllMaps, useMigrationEffect } from '@/hooks/use-persistence';

export default function OpenEditorPage() {
  useMigrationEffect();
  const navigate = useNavigate();
  React.useEffect(() => {
    const target = loadAllMaps()[0] ?? createMap('Untitled Map');
    void navigate(`/maps/${target.id}`, { replace: true });
  }, [navigate]);
  return (
    <div className="route-loading" role="status" aria-live="polite">
      Opening the editor…
    </div>
  );
}
