// Section 4.8: modal dialog shell — traps focus, closes on Escape,
// and restores focus to the element that opened it.

import * as React from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function DialogOverlay({
  labelledBy,
  onClose,
  children,
}: {
  /** id of the dialog's heading */
  labelledBy: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const onCloseRef = React.useRef(onClose);
  React.useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  React.useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel)?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null,
      );
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (!firstItem || !lastItem) return;
      if (e.shiftKey && document.activeElement === firstItem) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && document.activeElement === lastItem) {
        e.preventDefault();
        firstItem.focus();
      }
    }

    // WebKit can move focus past the document when native form controls are
    // skipped by the platform's keyboard-navigation preference. Recapture any
    // focus that escapes instead of relying only on first/last Tab detection.
    function onFocusIn(e: FocusEvent) {
      if (!panel || panel.contains(e.target as Node)) return;
      const firstItem = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).find(
        (el) => el.offsetParent !== null,
      );
      (firstItem ?? panel).focus();
    }

    document.addEventListener('keydown', onKey, true);
    document.addEventListener('focusin', onFocusIn, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('focusin', onFocusIn, true);
      // WebKit needs the modal subtree to finish unmounting before focus can
      // return to the opener. Do not steal focus if another modal replaced it.
      requestAnimationFrame(() => {
        if (opener?.isConnected && !document.querySelector('[role="dialog"][aria-modal="true"]')) {
          opener.focus();
        }
      });
    };
  }, []);

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- backdrop click closes; keyboard users close with Escape (handled above)
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background: 'rgba(10, 16, 24, 0.5)',
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        style={{ maxWidth: '100%', maxHeight: '100%', display: 'flex', outline: 'none' }}
      >
        {children}
      </div>
    </div>
  );
}
