import { lazy, Suspense, type ReactElement } from 'react';
import {
  createBrowserRouter,
  createMemoryRouter,
  Navigate,
  type RouteObject,
} from 'react-router-dom';

import { RouteError } from '@/app/RouteError';
import AppShell from '@/components/shell/AppShell';

// Every page is its own chunk: the shell loads first, a page's code only when it is opened.
const HomePage = lazy(() => import('@/pages/HomePage'));
const OpenEditorPage = lazy(() => import('@/pages/OpenEditorPage'));
const MapEditorPage = lazy(() => import('@/pages/MapEditorPage'));
const MapHistoryPage = lazy(() => import('@/pages/MapHistoryPage'));
const MapScenariosPage = lazy(() => import('@/pages/MapScenariosPage'));
const ScenarioPage = lazy(() => import('@/pages/ScenarioPage'));
const LearnPage = lazy(() => import('@/pages/LearnPage'));
const LearnModulePage = lazy(() => import('@/pages/LearnModulePage'));
const ChallengesPage = lazy(() => import('@/pages/ChallengesPage'));
const ReferencePage = lazy(() => import('@/pages/ReferencePage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

function RouteLoading() {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      Loading…
    </div>
  );
}

const page = (element: ReactElement) => <Suspense fallback={<RouteLoading />}>{element}</Suspense>;

// errorElement lives on each child so the AppShell (sidebar) stays mounted when a page's chunk
// fails to load; RouteError renders inside the Outlet. See @/app/staleChunk.
const child = (path: string, element: ReactElement): RouteObject =>
  path === '/'
    ? { index: true, element: page(element), errorElement: <RouteError /> }
    : { path: path.slice(1), element: page(element), errorElement: <RouteError /> };

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      child('/', <HomePage />),
      child('/editor', <OpenEditorPage />),
      child('/maps/:mapId', <MapEditorPage />),
      child('/maps/:mapId/history', <MapHistoryPage />),
      child('/maps/:mapId/scenarios', <MapScenariosPage />),
      child('/maps/:mapId/scenarios/:scenarioId', <ScenarioPage />),
      child('/learn', <LearnPage />),
      child('/learn/challenges', <ChallengesPage />),
      child('/learn/:moduleId', <LearnModulePage />),
      child('/reference', <ReferencePage />),
      // Retired pages: old links land on Home
      ...['/maps', '/scenarios', '/help', '/settings'].map((p) =>
        child(p, <Navigate to="/" replace />),
      ),
      child('/*', <NotFoundPage />),
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}

/** For tests: the same route table on an in-memory history. */
export function createTestRouter(initialEntries: string[]) {
  return createMemoryRouter(routes, { initialEntries });
}
