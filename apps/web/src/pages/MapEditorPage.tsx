// /maps/:mapId: loads the map from this browser's storage and opens the editor.
// /maps/new creates a map first.

import { useNavigate, useParams } from 'react-router-dom';
import * as React from 'react';
import { loadMap, createMap } from '@/hooks/use-persistence';
import { type WardleyMap } from '@wardley-canvas/core/domain/types';
import EditorLayout from '@/components/editor/EditorLayout';

export default function EditorPage() {
  const { mapId } = useParams() as { mapId: string };
  const navigate = useNavigate();

  const [map, setMap] = React.useState<WardleyMap | null>(null);
  const [notFound, setNotFound] = React.useState(false);

  React.useEffect(() => {
    if (mapId === 'new') {
      void navigate(`/maps/${createMap('Untitled Map').id}`, { replace: true });
      return;
    }
    const saved = loadMap(mapId);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads localStorage for the route's map
    setNotFound(!saved);
    setMap(saved);
  }, [mapId, navigate]);

  if (notFound) {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 32,
          gap: 12,
        }}
      >
        <h2
          style={{
            fontSize: 20,
            fontWeight: 650,
            color: 'var(--text)',
            margin: 0,
          }}
        >
          Map not found
        </h2>
        <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>
          The map "{mapId}" could not be found in your local storage.
        </p>
        <button
          onClick={() => void navigate('/')}
          style={{
            height: 34,
            padding: '0 16px',
            borderRadius: 6,
            background: 'var(--primary)',
            color: 'var(--text-on-primary)',
            border: 'none',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 550,
          }}
        >
          Back to projects
        </button>
      </div>
    );
  }

  if (!map) {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-muted)',
          fontSize: 13,
        }}
      >
        Loading…
      </div>
    );
  }

  // Remount per map: the editor reads initialMap only once
  return <EditorLayout key={map.id} initialMap={map} />;
}
