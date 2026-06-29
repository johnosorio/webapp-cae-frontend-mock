import type { Preview } from '@storybook/react-vite';
import React from 'react';
import '../src/index.css';
import { initialize, mswLoader } from 'msw-storybook-addon';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '../src/app/providers/I18nProvider/I18nProvider';
import { AuthContext } from '../src/app/providers/AuthProvider/AuthProvider';
import { mswHandlers } from './msw-handlers';

initialize({ onUnhandledRequest: 'bypass' });

const mockAuthValue = {
  isAuthenticated: true,
  user: {
    userId: 'u1',
    displayName: 'María López',
    email: 'maria@ontime.es',
    roles: ['cae-equipo-prl'],
    authenticated: true,
  },
  loading: false,
  logout: () => {},
};

const preview: Preview = {
  decorators: [
    (Story) => {
      const queryClient = React.useMemo(
        () => new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } }),
        [],
      );
      return (
        <QueryClientProvider client={queryClient}>
          <I18nProvider>
            <AuthContext.Provider value={mockAuthValue}>
              <Story />
            </AuthContext.Provider>
          </I18nProvider>
        </QueryClientProvider>
      );
    },
  ],
  loaders: [mswLoader],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      test: 'todo',
    },
    msw: { handlers: mswHandlers },
  },
};

export default preview;