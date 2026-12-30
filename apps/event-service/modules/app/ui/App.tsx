'use client';

import type { ReactNode } from 'react';
import { PreloaderScreen } from '@workspace/april-ui';
import {
    APRIL_BOOT_LOGO_SVG,
    BootPreloaderGate,
} from '@workspace/april-ui/feedback';
import { DealMiniHeader } from '@/modules/entities/EventDeal';
import { useApp } from '../lib/hooks/app';
import { useFitWindow } from '../lib/hooks/use-fit-window';
import { useSmallFrame } from '../lib/hooks/use-small-frame';
import { AppFrame } from './AppFrame';
import { PageWait } from './PageWait';
import { StartErrorScreen } from './StartErrorScreen';

export const App = ({ children }: { children: ReactNode }) => {
    const { isClient, isStarting, isStarted, isReady, error } = useApp();
    // вкладка карточки: фрейм с окно браузера, рамка, свой скролл
    const isSmall = useSmallFrame();
    // вкладка задачи: фрейм растёт за содержимым
    const isSelfSized = useFitWindow();

    return (
        <>
            {/* Заставка из layout уходит, когда есть что показать: страницу
                или ошибку запуска. */}
            <BootPreloaderGate ready={!isStarting} />
            {/* Второй раз она не вернётся, поэтому под ней такой же экран:
                он виден при повторном запуске и если старт затянулся и
                заставку сняло по времени. Знак вшит в код: картинку по
                адресу /logo браузер искал бы мимо /service. */}
            {isClient && isStarting && (
                <PreloaderScreen
                    variant="brand"
                    logoMarkup={APRIL_BOOT_LOGO_SVG}
                />
            )}
            {error ? (
                <StartErrorScreen error={error} />
            ) : (
                <AppFrame
                    selfSized={isSelfSized}
                    framed={isSmall}
                    header={isStarted ? <DealMiniHeader /> : null}
                >
                    {isReady ? children : !isStarting && <PageWait />}
                </AppFrame>
            )}
        </>
    );
};

export default App;
