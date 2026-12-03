import { useState, type Dispatch, type SetStateAction } from 'react';

/**
 * Local, editable draft of a value owned elsewhere (e.g. a field that commits on
 * blur). The draft resets whenever `source` changes (undo, source edit, another
 * panel). The reset happens during render rather than in an effect, so a stale
 * draft is never committed to the screen.
 */
export function useSyncedDraft<S, T>(
  source: S,
  toDraft: (source: S) => T,
): [T, Dispatch<SetStateAction<T>>] {
  const [draft, setDraft] = useState(() => toDraft(source));
  const [synced, setSynced] = useState(source);
  if (!Object.is(synced, source)) {
    setSynced(source);
    setDraft(toDraft(source));
  }
  return [draft, setDraft];
}
