'use client';

import type { ReactNode } from 'react';
import { LoadingScreen } from '@/modules/shared';
import { Preloader } from '@/modules/shared/Preloader';
import { DealMiniHeader } from '@/modules/entities/EventDeal';
import { useApp } from '../lib/hooks/app';
import { useSmallFrame } from '../lib/hooks/use-small-frame';
import { AppFrame } from './AppFrame';
import { StartErrorScreen } from './StartErrorScreen';

export const App = ({ children }: { children: ReactNode }) => {
    const { isStarting, isReady, error } = useApp();
    // вкладка карточки: фрейм с окно браузера, рамка, свой скролл
    const isSmall = useSmallFrame();

    if (error) return <StartErrorScreen error={error} />;

    return (
        <AppFrame framed={isSmall} header={isReady ? <DealMiniHeader /> : null}>
            {/* заставка сама уходит через секунду, дальше ждём с прелоадером */}
            {isStarting && <LoadingScreen />}
            {isReady ? children : <Preloader />}
        </AppFrame>
    );
};

export default App;
