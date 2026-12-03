// Editor shell — toolbar, then outline/palette · React Flow canvas · inspector. Both side
// panes collapse to a rail and resize by dragging their inner edge.
// Split/Source mode toggle.
// Responsive: panes stack around the canvas at ≤820px.

import * as React from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import {
  type WardleyMap,
  type Id,
  type MapElement,
  type Normalized,
  clampNormalized,
  generateId,
} from '@wardley-canvas/core/domain/types';
import { useMapEditor, type ActiveTool } from '@/hooks/use-map-editor';
import { saveMap } from '@/hooks/use-persistence';
import { validateMap } from '@wardley-canvas/core/domain/validation';
import EditorToolbar from './EditorToolbar';
import { WardleyFlow, type Positions } from '@/features/editor/canvas/WardleyFlow';
import { type PaletteItem, paletteItemById } from '@/features/editor/canvas/palette-dnd';
import MapInspector from './MapInspector';
import SourceEditor from './SourceEditor';
import { commitImport } from '@wardley-canvas/core/parser/import';
import ExportDialog from './ExportDialog';
import ImportDialog from './ImportDialog';
import { OutlinePane } from '@/features/editor/panes/OutlinePane';
import { InspectorPane } from '@/features/editor/panes/InspectorPane';
import {
  DEFAULT_PANELS,
  PANELS_STORAGE_KEY,
  PRACTICE_DEFAULT_PANELS,
  PRACTICE_PANELS_STORAGE_KEY,
  usePanelState,
} from '@/features/editor/panes/usePanelState';
import '@/features/editor/panes/panes.css';
import { DeleteConfirmDialog, ShortcutsDialog, DeleteRequestContext } from './EditorDialogs';
import { deletionImpact } from '@wardley-canvas/core/domain/editing';
import { countBySeverity } from '@wardley-canvas/core/domain/validation';

type EditorMode = 'visual' | 'split' | 'source';

const RAIL = '44px';
const SPLIT_SOURCE_WIDTH = 380;

/**
 * Practice mode embeds the editor in a learning challenge: nothing is written
 * to the map store, and the primary action is supplied by the host.
 */
interface PracticeOptions {
  onChange: (map: WardleyMap) => void;
  primaryLabel: string;
  onPrimary: () => void;
}

interface EditorLayoutProps {
  initialMap: WardleyMap;
  practice?: PracticeOptions;
}

export default function EditorLayout(props: EditorLayoutProps) {
  return (
    <ReactFlowProvider>
      <EditorWorkspace {...props} />
    </ReactFlowProvider>
  );
}

function EditorWorkspace({ initialMap, practice }: EditorLayoutProps) {
  const requestDeleteRef = React.useRef<(ids: Id[]) => void>(() => {});
  const editor = useMapEditor(initialMap, {
    onDeleteRequest: (ids) => requestDeleteRef.current(ids),
  });
  const { map, state, saveState, setSaveState } = editor;
  const [editorMode, setEditorMode] = React.useState<EditorMode>('visual');
  const [showExport, setShowExport] = React.useState(false);
  const [showImport, setShowImport] = React.useState(false);
  const [{ outlineOpen, outlineWidth, inspectorOpen, inspectorWidth }, setPanels] = usePanelState(
    practice ? PRACTICE_PANELS_STORAGE_KEY : PANELS_STORAGE_KEY,
    practice ? PRACTICE_DEFAULT_PANELS : DEFAULT_PANELS,
  );
  const [showShortcuts, setShowShortcuts] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState<Id[] | null>(null);
  const [announcement, setAnnouncement] = React.useState('');

  // Deleting something other parts of the map rely on is previewed first
  const requestDelete = React.useCallback(
    (ids: Id[]) => {
      if (ids.length === 0) return;
      if (deletionImpact(editor.map, ids).length === 0) editor.removeElements(ids);
      else setPendingDelete(ids);
    },
    [editor],
  );
  React.useLayoutEffect(() => {
    requestDeleteRef.current = requestDelete;
  }, [requestDelete]);

  const toggleOutline = React.useCallback(
    () => setPanels((p) => ({ outlineOpen: !p.outlineOpen })),
    [setPanels],
  );
  const toggleInspector = React.useCallback(
    () => setPanels((p) => ({ inspectorOpen: !p.inspectorOpen })),
    [setPanels],
  );
  // The outline's right edge grows with rightward movement; the inspector's left edge grows with
  // leftward movement (hence `- dx`).
  const resizeOutline = React.useCallback(
    (dx: number) => setPanels((p) => ({ outlineWidth: p.outlineWidth + dx })),
    [setPanels],
  );
  const resizeInspector = React.useCallback(
    (dx: number) => setPanels((p) => ({ inspectorWidth: p.inspectorWidth - dx })),
    [setPanels],
  );

  // '?' opens the shortcut reference
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
        target.closest?.('[role="dialog"]')
      )
        return;
      if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts(true);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Callbacks for viewport control (passed down to the canvas)
  const fitRef = React.useRef<() => void>(() => {});
  const zoomInRef = React.useRef<() => void>(() => {});
  const zoomOutRef = React.useRef<() => void>(() => {});

  // --------------------------------------------------------------------------
  // Canvas interactions
  // --------------------------------------------------------------------------

  const handleCanvasClick = React.useCallback(
    (evolution: Normalized, visibility: Normalized) => {
      if (editor.activeTool === 'add-anchor') {
        editor.addElement('anchor', 'User', evolution, visibility);
      } else if (editor.activeTool === 'add-component') {
        editor.addElement(
          'component',
          `Component ${map.elements.length + 1}`,
          evolution,
          visibility,
        );
      } else {
        editor.deselect();
      }
    },
    [editor, map.elements.length],
  );

  // Two-click dependency tool: first click picks the source, the second the target; clicking the
  // source again cancels.
  const handleLinkClick = React.useCallback(
    (id: Id) => {
      if (!editor.linkSourceId) editor.setLinkSource(id);
      else if (editor.linkSourceId === id) editor.setLinkSource(null);
      else editor.createDependency(editor.linkSourceId, id);
    },
    [editor],
  );

  const handleLinkCreate = React.useCallback(
    (fromId: Id, toId: Id) => {
      editor.createDependency(fromId, toId);
    },
    [editor],
  );
  const handleLinkToNew = React.useCallback(
    (fromId: Id, evolution: Normalized, visibility: Normalized) => {
      const el = editor.addElement(
        'component',
        `Component ${map.elements.length + 1}`,
        evolution,
        visibility,
      );
      editor.createDependency(fromId, el.id);
    },
    [editor, map.elements.length],
  );

  // Live drag preview (no undo step) and one undo step on drop, for every dragged element
  const handlePreviewMoves = React.useCallback(
    (positions: Positions) => editor.previewMoves(positions),
    [editor],
  );
  const handleCommitMoves = React.useCallback(
    (positions: Positions) => editor.commitMoves(positions),
    [editor],
  );

  const handleMoveNote = React.useCallback(
    (id: Id, x: Normalized, y: Normalized) => {
      editor.patchMap({
        annotations: map.annotations.map((a) => (a.id === id ? { ...a, x, y } : a)),
      });
    },
    [editor, map.annotations],
  );

  const addNote = React.useCallback(
    (x: Normalized, y: Normalized) => {
      const id = generateId('note');
      editor.patchMap({ annotations: [...map.annotations, { id, text: 'Note', x, y }] });
      editor.select([id]);
    },
    [editor, map.annotations],
  );

  // Place a palette item at a point: a note becomes an annotation, everything else an element
  // carrying the item's preset (kind, sourcing shade, inertia).
  const placePaletteItem = React.useCallback(
    (item: PaletteItem, evolution: Normalized, visibility: Normalized) => {
      if (item.note) {
        addNote(evolution, visibility);
        return;
      }
      // A pipeline is a parent component plus a box spanning a range of evolution beneath it.
      if (item.pipeline) {
        const id = generateId('el');
        const el: MapElement = {
          id,
          kind: 'component',
          name: item.defaultName ?? 'Pipeline',
          componentType: 'unspecified',
          evolution: clampNormalized(evolution),
          visibility: clampNormalized(visibility),
        };
        const start = clampNormalized(evolution - 0.12);
        const end = clampNormalized(evolution + 0.12);
        editor.patchMap({
          elements: [...map.elements, el],
          pipelines: [
            ...map.pipelines,
            {
              id: generateId('pipe'),
              parentElementId: id,
              memberElementIds: [],
              startEvolution: Math.min(start, end),
              endEvolution: Math.max(start, end),
            },
          ],
        });
        editor.select([id]);
        return;
      }
      const p = item.preset!;
      const extra: Partial<MapElement> = {};
      if (p.sourcing) extra.sourcing = p.sourcing;
      if (p.inertia) extra.inertia = true;
      if (p.componentType) extra.componentType = p.componentType;
      // A plain component is numbered; typed items keep their descriptive default name.
      const name =
        p.kind === 'component' && !p.sourcing && !p.inertia
          ? `Component ${map.elements.length + 1}`
          : (item.defaultName ?? 'Component');
      editor.addElement(p.kind, name, evolution, visibility, extra);
    },
    [editor, addNote, map.elements, map.pipelines],
  );

  // Palette: dropped at a point on the map, or added without a pointer at a default position
  const handlePaletteDrop = React.useCallback(
    (itemId: string, evolution: Normalized, visibility: Normalized) => {
      const item = paletteItemById(itemId);
      if (item) placePaletteItem(item, evolution, visibility);
    },
    [placePaletteItem],
  );
  const handlePaletteAdd = React.useCallback(
    (itemId: string) => {
      const item = paletteItemById(itemId);
      if (!item) return;
      if (item.note) {
        addNote(0.05, 0.95);
        return;
      }
      // Default placement mirrors keyboard creation: anchors up top, components stepped down so
      // they do not stack exactly.
      const count = map.elements.length;
      const anchor = item.preset!.kind === 'anchor';
      const evolution = anchor ? 0.5 : 0.35 + (count % 4) * 0.1;
      const visibility = anchor ? 0.92 : Math.max(0.1, 0.75 - (count % 6) * 0.1);
      placePaletteItem(item, evolution, visibility);
    },
    [placePaletteItem, addNote, map.elements.length],
  );

  // Autosave on change (not on every pointer move of a drag in progress)
  const dragging = state.previewBase !== null;
  React.useEffect(() => {
    if (practice) return;
    if (state.saveState === 'unsaved' && !dragging) {
      // Every change is stored in this browser right away; there is no separate "save"
      try {
        saveMap(map);
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    }
  }, [map, state.saveState, dragging, practice, setSaveState]);

  // Practice hosts receive every committed change instead
  const onPracticeChange = practice?.onChange;
  React.useEffect(() => {
    if (onPracticeChange && !dragging) onPracticeChange(map);
  }, [map, dragging, onPracticeChange]);

  // Announce selection, creation/deletion, validation totals and save failures
  const prevRef = React.useRef({
    ids: editor.selectedIds,
    count: map.elements.length,
    errors: -1,
    save: saveState,
  });
  React.useEffect(() => {
    if (dragging) return;
    const prev = prevRef.current;
    const msgs: string[] = [];
    const nameOf = (id: Id) =>
      map.elements.find((e) => e.id === id)?.name ??
      (map.dependencies.some((d) => d.id === id) ? 'dependency' : null);
    if (map.elements.length > prev.count) {
      const added = map.elements.slice(prev.count).map((e) => e.name);
      msgs.push(`Added ${added.join(', ')}.`);
    } else if (map.elements.length < prev.count) {
      const n = prev.count - map.elements.length;
      msgs.push(`Deleted ${n} element${n === 1 ? '' : 's'}.`);
    }
    if (editor.selectedIds.join() !== prev.ids.join()) {
      const names = editor.selectedIds.map(nameOf).filter(Boolean);
      msgs.push(names.length ? `Selected ${names.join(', ')}.` : 'Selection cleared.');
    }
    const errors = countBySeverity(validateMap(map)).error;
    if (prev.errors !== -1 && errors !== prev.errors) {
      msgs.push(
        errors === 0
          ? 'No structural errors.'
          : `${errors} structural error${errors === 1 ? '' : 's'}.`,
      );
    }
    // Saving is automatic, so only a failure is worth interrupting for
    if (saveState !== prev.save && saveState === 'error') msgs.push('Could not save.');
    prevRef.current = {
      ids: editor.selectedIds,
      count: map.elements.length,
      errors,
      save: saveState,
    };
    // The live region reports differences from the previous render, which only an effect can see.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- announcing a change, not deriving state
    if (msgs.length) setAnnouncement(msgs.join(' '));
  }, [map, editor.selectedIds, saveState, dragging]);

  const bodyColumns =
    editorMode === 'source'
      ? 'minmax(0, 1fr)'
      : [
          outlineOpen ? `${outlineWidth}px` : RAIL,
          'minmax(0, 1fr)',
          editorMode === 'split'
            ? `${SPLIT_SOURCE_WIDTH}px`
            : inspectorOpen
              ? 'var(--inspector-col)'
              : RAIL,
        ].join(' ');

  const inspectorTitle = (() => {
    if (editor.selectedIds.length > 1) return `${editor.selectedIds.length} selected`;
    const id = editor.selectedIds[0];
    if (!id) return map.title || 'Map';
    const el = map.elements.find((e) => e.id === id);
    if (el) return el.name;
    if (map.dependencies.some((d) => d.id === id)) return 'Dependency';
    const note = map.annotations.find((a) => a.id === id);
    return note ? 'Note' : map.title || 'Map';
  })();

  return (
    <DeleteRequestContext.Provider value={requestDelete}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          overflow: 'hidden',
          minWidth: 0,
          minHeight: 0,
        }}
      >
        {/* Toolbar */}
        <EditorToolbar
          title={map.title}
          onRename={editor.setTitle}
          saveState={saveState}
          canUndo={editor.canUndo}
          canRedo={editor.canRedo}
          activeTool={editor.activeTool}
          hasSelection={editor.selectedIds.length > 0}
          onUndo={editor.undo}
          onRedo={editor.redo}
          onDelete={() => requestDelete(editor.selectedIds)}
          onShowShortcuts={() => setShowShortcuts(true)}
          onSetTool={(tool, viaKeyboard) => {
            if (viaKeyboard && (tool === 'add-anchor' || tool === 'add-component')) {
              editor.placeElement(tool === 'add-anchor' ? 'anchor' : 'component');
            } else {
              editor.setTool(tool);
            }
          }}
          onFitMap={() => fitRef.current()}
          onZoomIn={() => zoomInRef.current()}
          onZoomOut={() => zoomOutRef.current()}
          onPrimary={practice?.onPrimary}
          variant={practice ? 'practice' : 'map'}
          primaryLabel={practice?.primaryLabel}
          editorMode={editorMode}
          onSetEditorMode={setEditorMode}
          onImport={() => setShowImport(true)}
          onExport={() => setShowExport(true)}
        />

        {/* Canvas + Inspector (visual/split/source modes) */}
        {/* Polite live region for editor announcements */}
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
          data-testid="editor-announcer"
        >
          {announcement}
        </div>

        <div
          className="editor-body"
          style={{
            gridTemplateColumns: bodyColumns,
            ['--inspector-w' as string]: `${inspectorWidth}px`,
          }}
        >
          {editorMode !== 'source' && (
            <OutlinePane
              map={map}
              selectedIds={editor.selectedIds}
              onSelect={(id) => editor.select([id])}
              onAdd={handlePaletteAdd}
              collapsed={!outlineOpen}
              onToggle={toggleOutline}
              onResize={resizeOutline}
            />
          )}
          {/* Canvas pane — hidden in source-only mode */}
          {editorMode !== 'source' && (
            <div className="editor-canvas">
              {map.elements.length === 0 && editorMode === 'visual' && (
                <CanvasEmptyState activeTool={editor.activeTool} onSetTool={editor.setTool} />
              )}
              <WardleyFlow
                map={map}
                selectedIds={editor.selectedIds}
                highlightIds={editor.highlightIds}
                activeTool={editor.activeTool}
                linkSourceId={editor.linkSourceId}
                onSelect={editor.select}
                onLinkClick={handleLinkClick}
                onCanvasClick={handleCanvasClick}
                onPreviewMoves={handlePreviewMoves}
                onCommitMoves={handleCommitMoves}
                onMoveNote={handleMoveNote}
                onLinkCreate={handleLinkCreate}
                onLinkToNew={handleLinkToNew}
                onLabelMove={(id, offset) =>
                  editor.updateElement(id, { labelOffset: offset ?? undefined })
                }
                onLabelRename={(id, name) => editor.updateElement(id, { name })}
                onPipelineResize={(id, start, end) =>
                  editor.patchMap({
                    pipelines: map.pipelines.map((p) =>
                      p.id === id ? { ...p, startEvolution: start, endEvolution: end } : p,
                    ),
                  })
                }
                onPaletteDrop={handlePaletteDrop}
                onFitRequested={(fn) => {
                  fitRef.current = fn;
                }}
                onZoomInRequested={(fn) => {
                  zoomInRef.current = fn;
                }}
                onZoomOutRequested={(fn) => {
                  zoomOutRef.current = fn;
                }}
              />
            </div>
          )}

          {/* Source pane — shown in split and source modes */}
          {editorMode !== 'visual' && (
            <div
              className={
                editorMode === 'split' ? 'editor-source editor-source--split' : 'editor-source'
              }
            >
              <SourceEditor map={map} onMapChange={(updated) => editor.replaceMap(updated)} />
            </div>
          )}

          {/* Inspector — only in visual mode */}
          {editorMode === 'visual' && (
            <InspectorPane
              title={inspectorTitle}
              collapsed={!inspectorOpen}
              onToggle={toggleInspector}
              onResize={resizeInspector}
            >
              <MapInspector map={map} selectedIds={editor.selectedIds} editor={editor} />
            </InspectorPane>
          )}
        </div>

        {/* Dialogs */}
        {showExport && <ExportDialog map={map} onClose={() => setShowExport(false)} />}
        {showImport && (
          <ImportDialog
            currentMap={map}
            onImport={(preview) => {
              editor.replaceMap(commitImport(map, preview));
            }}
            onClose={() => setShowImport(false)}
          />
        )}
        {showShortcuts && <ShortcutsDialog onClose={() => setShowShortcuts(false)} />}
        {pendingDelete && (
          <DeleteConfirmDialog
            names={pendingDelete.map(
              (id) => map.elements.find((e) => e.id === id)?.name ?? 'dependency',
            )}
            impact={deletionImpact(map, pendingDelete)}
            onConfirm={() => {
              editor.removeElements(pendingDelete);
              setPendingDelete(null);
            }}
            onCancel={() => setPendingDelete(null)}
          />
        )}
      </div>
    </DeleteRequestContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Empty state overlay
// ---------------------------------------------------------------------------

function CanvasEmptyState({
  activeTool,
  onSetTool,
}: {
  activeTool: ActiveTool;
  onSetTool: (tool: ActiveTool) => void;
}) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 5,
        gap: 12,
      }}
    >
      <p
        style={{
          fontSize: 14,
          color: 'var(--text-muted)',
          margin: 0,
          textAlign: 'center',
        }}
      >
        Start by adding an anchor (user or stakeholder)
      </p>
      {activeTool !== 'add-anchor' && (
        <button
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
            pointerEvents: 'all',
          }}
          onClick={() => onSetTool('add-anchor')}
        >
          Add anchor
        </button>
      )}
    </div>
  );
}
