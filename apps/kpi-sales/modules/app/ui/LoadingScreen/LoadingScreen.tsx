'use client';

import { useEffect } from 'react';
import { PreloaderScreen } from '@workspace/april-ui';
import { preloadProcessingAssets } from '@workspace/april-ui/feedback';
import { usePace } from './usePace';

/**
 * App-обёртка над единым прелоадером монорепы (@workspace/april-ui):
 * локально остаётся только pace. Виден, пока приложение не готово, — без
 * таймера скрытия: раньше он гас через 1,2 с, и до конца старта экран был
 * пустым. Пока прелоадер виден, подгружаем картинку и таймер экрана
 * «конструируем отчёт» — он идёт следующим и должен появиться сразу целиком.
 * Вариант анимации: 'minimal' | 'orb' | 'aurora' | 'liquid'.
 */
const LoadingScreen = () => {
    usePace();
    useEffect(() => {
        preloadProcessingAssets();
    }, []);

    return <PreloaderScreen variant="brand" logoSrc="/logo/april-x.svg" />;
};

export default LoadingScreen;
