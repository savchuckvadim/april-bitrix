'use client';

import * as React from 'react';
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import { Provider } from 'react-redux';
import { store } from '@/modules/app/model/store';
import { ApiProvider } from './ApiProvider';
import { AppChartsVisibility } from './AppChartsVisibility';
import { ConnectionNotice } from '@workspace/april-ui/feedback';
import { AprilThemeProvider } from '@workspace/theme';

export function Providers({ children }: { children: React.ReactNode }) {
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
                        <AppChartsVisibility>{children}</AppChartsVisibility>
                    </ApiProvider>
                </AprilThemeProvider>
            </NextThemesProvider>
        </Provider>
    );
}
