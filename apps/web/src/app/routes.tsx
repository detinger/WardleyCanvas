import { lazy, Suspense, type ReactElement } from 'react';
import { createBrowserRouter, createMemoryRouter, type RouteObject } from 'react-router-dom';

import { RouteError } from '@/app/RouteError';
import AppShell from '@/components/shell/AppShell';

// Every page is its own chunk: the shell loads first, a page's code only when it is opened.
const HomePage = lazy(() => import('@/pages/HomePage'));
const MapsPage = lazy(() => import('@/pages/MapsPage'));
const MapEditorPage = lazy(() => import('@/pages/MapEditorPage'));
const MapHistoryPage = lazy(() => import('@/pages/MapHistoryPage'));
const MapScenariosPage = lazy(() => import('@/pages/MapScenariosPage'));
const ScenarioPage = lazy(() => import('@/pages/ScenarioPage'));
const ScenariosIndexPage = lazy(() => import('@/pages/ScenariosIndexPage'));
const LearnPage = lazy(() => import('@/pages/LearnPage'));
const LearnModulePage = lazy(() => import('@/pages/LearnModulePage'));
const ChallengesPage = lazy(() => import('@/pages/ChallengesPage'));
const ReferencePage = lazy(() => import('@/pages/ReferencePage'));
const HelpPage = lazy(() => import('@/pages/HelpPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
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
      child('/maps', <MapsPage />),
      child('/maps/:mapId', <MapEditorPage />),
      child('/maps/:mapId/history', <MapHistoryPage />),
      child('/maps/:mapId/scenarios', <MapScenariosPage />),
      child('/maps/:mapId/scenarios/:scenarioId', <ScenarioPage />),
      child('/scenarios', <ScenariosIndexPage />),
      child('/learn', <LearnPage />),
      child('/learn/challenges', <ChallengesPage />),
      child('/learn/:moduleId', <LearnModulePage />),
      child('/reference', <ReferencePage />),
      child('/help', <HelpPage />),
      child('/settings', <SettingsPage />),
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
