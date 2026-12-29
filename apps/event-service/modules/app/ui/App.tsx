'use client';

import { LoadingScreen } from '@/modules/shared';

import { useApp } from '../lib/hooks/app';
import { DealMiniHeader } from '@/modules/entities/EventDeal';
import { useSmallFrame } from '../lib/hooks/use-small-frame';
import { AppFrame } from './AppFrame';

export const App = ({ children }: { children: React.ReactNode }) => {
    const { initialized, isLoading, isClient } = useApp();
    // вкладка карточки: фрейм с окно браузера, рамка, свой скролл
    const isSmall = useSmallFrame();

    const isReady = isClient && initialized && !isLoading;
    return (
        <AppFrame framed={isSmall} header={isReady ? <DealMiniHeader /> : null}>
            {isReady ? children : <LoadingScreen />}
        </AppFrame>
    );
};

export default App;
