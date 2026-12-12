import { lazy, Suspense, type ReactNode } from 'react';
import { createHashRouter } from 'react-router';
import { Loading } from '@/shared/ui';
import { AppLayout } from './layout/AppLayout';

// Each page is a separate chunk: opening the dashboard does not download the journal and vice versa.
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage'));
const IncidentsPage = lazy(() => import('@/pages/incidents/IncidentsPage'));
const UnitPage = lazy(() => import('@/pages/unit/UnitPage'));

const page = (node: ReactNode) => <Suspense fallback={<Loading />}>{node}</Suspense>;

// Hash routing works on static hosting (GitHub Pages) without server-side rewrites.
export const router = createHashRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: page(<DashboardPage />) },
      { path: 'incidents', element: page(<IncidentsPage />) },
      { path: 'units/:unitId', element: page(<UnitPage />) },
    ],
  },
]);
