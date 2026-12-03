import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { watchPageTitle } from '@/lib/page-title';
import { AppProviders } from './providers/AppProviders';
import { router } from './router';

export default function App(): JSX.Element {
  useEffect(() => watchPageTitle(), []);

  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
