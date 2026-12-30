'use client';

import type { ReactNode } from 'react';
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import { Provider } from 'react-redux';
import { ConnectionNotice } from '@workspace/april-ui/feedback';
import { AprilThemeProvider } from '@workspace/theme';
import { store } from '@/modules/app/model/store';
import { ErrorBoundary } from '@/modules/app/providers/ErrorBoundary';
import App from '@/modules/app/ui/App';
import { EventRouter } from '@/modules/processes/event';
import { ApiProvider } from './api-provider';

export function Providers({ children }: { children: ReactNode }) {
    return (
        <Provider store={store}>
            <NextThemesProvider
                attribute="class"
                defaultTheme="light"
                enableSystem
                disableTransitionOnChange
                enableColorScheme
            >
                <AprilThemeProvider>
                    <ConnectionNotice />
                    <ApiProvider>
                        <ErrorBoundary>
                            {/* Шаг процесса сменился — открываем его страницу. */}
                            <EventRouter />
                            <App>{children}</App>
                        </ErrorBoundary>
                    </ApiProvider>
                </AprilThemeProvider>
            </NextThemesProvider>
        </Provider>
    );
}
