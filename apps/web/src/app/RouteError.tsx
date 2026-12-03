import { useRouteError } from 'react-router-dom';

import PageLayout from '@/components/shell/PageLayout';

import { isChunkLoadError, reloadForStaleChunk } from './staleChunk';

/**
 * Route-level error boundary. A failed page chunk is almost always a stale deploy: the
 * `vite:preloadError` handler reloads before this renders, so this is the fallback for when the
 * reload guard has already fired (e.g. the user is offline). Other errors show a generic message.
 */
export function RouteError() {
  const error = useRouteError();
  const stale = isChunkLoadError(error);
  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : 'Unknown error';
  return (
    <PageLayout
      title={stale ? 'Update available' : 'Something went wrong'}
      intro={
        stale
          ? 'This page couldn’t load because a newer version of Wardley Canvas was published. Your maps are saved in this browser.'
          : message
      }
      actions={
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => (stale ? reloadForStaleChunk() : window.location.reload())}
        >
          Reload
        </button>
      }
    >
      {null}
    </PageLayout>
  );
}
