// Click-to-rename text: shows the name as a button; clicking it (or Enter/F2 on it) turns it into an
// input. Enter or leaving the field saves, Escape cancels. An empty name is not saved.

import * as React from 'react';
import { Pencil } from 'lucide-react';
import './rename-field.css';

export interface RenameFieldProps {
  value: string;
  onRename: (name: string) => void;
  /** What is being renamed, for the accessible names ("map" → "Rename map: Tea Shop"). */
  noun?: string;
  className?: string;
}

export function RenameField({ value, onRename, noun = 'map', className }: RenameFieldProps) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(value);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  // Guards against saving twice (Enter, then the blur that unmounting the input causes).
  const done = React.useRef(false);

  React.useLayoutEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const start = () => {
    done.current = false;
    setDraft(value);
    setEditing(true);
  };
  const finish = (save: boolean, refocus: boolean) => {
    if (done.current) return;
    done.current = true;
    const name = draft.trim();
    if (save && name && name !== value) onRename(name);
    setEditing(false);
    if (refocus) requestAnimationFrame(() => buttonRef.current?.focus());
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        className={['rename-field__input', className].filter(Boolean).join(' ')}
        aria-label={`Rename ${noun}`}
        value={draft}
        maxLength={200}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => finish(true, false)}
        onKeyDown={(e) => {
          // Keep editor shortcuts (Delete, A, …) out of the field
          e.stopPropagation();
          if (e.key === 'Enter') {
            e.preventDefault();
            finish(true, true);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            finish(false, true);
          }
        }}
      />
    );
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      className={['rename-field', className].filter(Boolean).join(' ')}
      onClick={start}
      onKeyDown={(e) => {
        if (e.key === 'F2') {
          e.preventDefault();
          start();
        }
      }}
      aria-label={`Rename ${noun}: ${value}`}
      title={`Rename ${noun}`}
    >
      <span className="rename-field__text">{value}</span>
      <Pencil size={12} className="rename-field__icon" aria-hidden="true" />
    </button>
  );
}
