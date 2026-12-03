// Section 3.2: Primary editor route — /maps/:mapId
// Loads map from localStorage, shows EditorLayout, handles new/not-found cases.

import { useNavigate, useParams } from 'react-router-dom';
import * as React from 'react';
import {
  loadMap,
  loadDraft,
  clearDraft,
  resolveRecovery,
  createMap,
  useMigrationEffect,
} from '@/hooks/use-persistence';
import { type WardleyMap } from '@wardley-canvas/core/domain/types';
import EditorLayout from '@/components/editor/EditorLayout';

export default function EditorPage() {
  useMigrationEffect();
  const { mapId } = useParams() as { mapId: string };
  const navigate = useNavigate();

  const [map, setMap] = React.useState<WardleyMap | null>(null);
  const [draftExists, setDraftExists] = React.useState(false);
  const [useDraft, setUseDraft] = React.useState(false);
  const [notFound, setNotFound] = React.useState(false);

  React.useEffect(() => {
    if (mapId === 'new') {
      const newMap = createMap('Untitled Map');
      void navigate(`/maps/${newMap.id}`, { replace: true });
      return;
    }

    const decision = resolveRecovery(loadMap(mapId), loadDraft(mapId));
    switch (decision.kind) {
      case 'not-found':
        // eslint-disable-next-line react-hooks/set-state-in-effect -- reads storage after useMigrationEffect has run and has side effects (clearDraft, redirect for /maps/new)
        setNotFound(true);
        return;
      case 'offer-draft':
        // Draft differs from the saved map — ask user
        setDraftExists(true);
        setMap(decision.saved);
        return;
      case 'saved':
        // A draft identical to the saved map is stale
        clearDraft(mapId);
        setMap(decision.map);
        return;
      case 'draft-only':
        setMap(decision.map);
        return;
    }
  }, [mapId, navigate]);

  const handleUseDraft = () => {
    const draft = loadDraft(mapId);
    if (draft) setMap(draft);
    setDraftExists(false);
    setUseDraft(true);
  };

  const handleDiscardDraft = () => {
    clearDraft(mapId);
    setDraftExists(false);
  };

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

  return (
    <>
      {/* Draft recovery banner */}
      {draftExists && (
        <DraftRecoveryBanner onUseDraft={handleUseDraft} onDiscard={handleDiscardDraft} />
      )}
      {/* Remount when the draft is chosen: the editor reads initialMap only once */}
      <EditorLayout key={useDraft ? 'draft' : 'saved'} initialMap={map} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Draft recovery banner
// ---------------------------------------------------------------------------

function DraftRecoveryBanner({
  onUseDraft,
  onDiscard,
}: {
  onUseDraft: () => void;
  onDiscard: () => void;
}) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 16px',
        background: 'var(--warning-soft)',
        borderBottom: '1px solid var(--warning)',
        fontSize: 13,
        color: 'var(--text)',
        flexShrink: 0,
      }}
    >
      <span style={{ flex: 1 }}>
        An unsaved draft was found from your previous session.{' '}
        <strong>Would you like to recover it?</strong>
      </span>
      <button
        onClick={onUseDraft}
        style={{
          height: 28,
          padding: '0 12px',
          borderRadius: 6,
          background: 'var(--warning)',
          color: '#fff',
          border: 'none',
          cursor: 'pointer',
          fontSize: 12,
          fontWeight: 550,
        }}
      >
        Recover draft
      </button>
      <button
        onClick={onDiscard}
        style={{
          height: 28,
          padding: '0 12px',
          borderRadius: 6,
          background: 'none',
          color: 'var(--text-muted)',
          border: '1px solid var(--border)',
          cursor: 'pointer',
          fontSize: 12,
        }}
      >
        Discard
      </button>
    </div>
  );
}
