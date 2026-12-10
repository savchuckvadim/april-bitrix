'use client';

import { useContext } from 'react';
import { ColorContext } from '../provider/Theme';

/**
 * Масштаб UI. `scale` — итоговый (на <html>), `setScale` — программная
 * установка (не считается выбором пользователя), `chooseScale` — выбор
 * пользователя кнопками масштаба.
 */
export const useUIScale = () => {
    const ctx = useContext(ColorContext);
    if (!ctx)
        throw new Error('useUIScale must be used within AprilThemeProvider');
    const { scale, setScale, chooseScale } = ctx;
    return { scale, setScale, chooseScale };
};
