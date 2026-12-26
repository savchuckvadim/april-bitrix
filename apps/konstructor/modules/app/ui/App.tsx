'use client';

import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { BootPreloaderGate } from '@workspace/april-ui/feedback';

import { useApp } from '../lib/hooks/app';
import { useSmallFrameAlign } from '../lib/hooks/use-small-frame-align';
import { IS_PROD } from '../consts/app-global';
import { store } from '../model/store';
import { AppPreloader } from './AppPreloader';
import { GATE_SCREENS } from './gate-screens';

declare global {
    interface Window {
        /** Dev-консоль: store.getState() в браузере (dev-guide §7) */
        store?: typeof store;
    }
}

/**
 * Гейт приложения: инициализация Bitrix → готовый экран.
 *
 * Экран загрузки один — SSR boot-прелоадер из корневого layout; гасится, когда
 * приложение готово (гидратации для этого мало). AppPreloader (тот же знак) —
 * на повторную инициализацию (⟳) и долгое действие «документ → сделка», когда
 * boot-прелоадера в DOM уже нет.
 *
 * Во вкладке карточки фрейм при входе сам встаёт на весь экран (сессию
 * запускает app-init): пока карточка прокручивается к шапке приложения, экран
 * загрузки остаётся — пробные прокрутки и смена высоты идут под ним.
 */
export const App = ({ children }: { children: ReactNode }) => {
    const { app, initialized, isLoading, isClient } = useApp();
    const { isHoldingLoader } = useSmallFrameAlign();

    // Dev-консоль: store.getState() в браузере (рецепты — docs/dev-guide.md §7)
    useEffect(() => {
        if (!IS_PROD) {
            window.store = store;
        }
    }, []);

    const isReady = isClient && initialized && !isLoading;
    const errorMessage = isClient && app.error.status ? app.error.message : null;
    const GateScreen = errorMessage ? GATE_SCREENS.get(errorMessage) : undefined;
    const isGate = Boolean(GateScreen);

    return (
        <>
            {/* Гейт-экран — тоже «готово»: иначе прелоадер висел бы над ним
                до предохранителя maxWaitMs. */}
            <BootPreloaderGate ready={(isReady || isGate) && !isHoldingLoader} />
            {GateScreen ? <GateScreen /> : null}
            {!isGate && (
                <>
                    {!isReady && isClient && <AppPreloader />}
                    {isReady ? children : null}
                    {/* долгое действие (документ → сделка): поверх экрана, до ухода в сделку */}
                    {isReady && app.busy ? <AppPreloader title={app.busy} /> : null}
                </>
            )}
        </>
    );
};

export default App;
