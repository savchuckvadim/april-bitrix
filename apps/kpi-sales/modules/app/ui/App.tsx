'use client';

import { BootPreloaderGate } from '@workspace/april-ui/feedback';
import LoadingScreen from './LoadingScreen/LoadingScreen';
import { useApp } from '../lib/hooks/useApp';
import { useAppLayoutKindSync } from '../lib/hooks/use-app-layout-kind-sync';
import { useAppSelector } from '../lib/hooks/redux';
import {
    NON_AUTH_ERROR,
    NO_FRAME_USER_ERROR,
} from '../lib/initialize/app-init.util';
import { NonAuthScreen } from './NonAuthScreen';
import { NoFrameUserScreen } from './NoFrameUserScreen';

/**
 * Гейт приложения: инициализация Bitrix → готовый экран.
 *
 * Экран загрузки один — SSR boot-прелоадер из корневого layout: он гаснет,
 * когда приложение готово (или показало экран ошибки), а не сразу после
 * гидратации — иначе между ним и экраном отчёта был пустой экран.
 * LoadingScreen под ним — запасной: виден, только если прелоадер погас по
 * предохранителю (инициализация дольше maxWaitMs).
 */
export const App = ({ children }: { children: React.ReactNode }) => {
    // Каркас страницы — в стор до инициализации: на /calls цепочка отчёта
    // не запускается (feature/report-flow, report-chain.listener).
    useAppLayoutKindSync();
    const { initialized, isMounted, isLoading } = useApp();
    const error = useAppSelector(state => state.app.error);

    const isReady = isMounted && initialized && !isLoading;
    const hasError = isMounted && error.status;
    // Экран ошибки — тоже «готово»: иначе прелоадер висел бы над ним.
    const bootGate = <BootPreloaderGate ready={isReady || hasError} />;

    if (hasError && error.message === NO_FRAME_USER_ERROR) {
        return (
            <>
                {bootGate}
                <NoFrameUserScreen />
            </>
        );
    }

    if (hasError) {
        return (
            <>
                {bootGate}
                {error.message === NON_AUTH_ERROR ? (
                    <NonAuthScreen />
                ) : (
                    <div className="flex min-h-screen items-center justify-center p-4 text-muted-foreground">
                        {error.message || 'Ошибка инициализации приложения'}
                    </div>
                )}
            </>
        );
    }

    return (
        <>
            {bootGate}
            <div className="p-4">
                {isReady ? children : <LoadingScreen />}
            </div>
        </>
    );
};

export default App;
