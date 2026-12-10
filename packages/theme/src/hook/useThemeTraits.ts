'use client';

import { useContext } from 'react';
import { ColorContext } from '../provider/Theme';
import {
    DEFAULT_THEME_TRAITS,
    type ThemeTraits,
} from '../model/theme-traits';

/**
 * Черты текущей схемы для JS: то, что меняет разметку (кнопки вместо
 * радио, таблица вместо карточек, нет «Отмены»).
 *
 * Вне провайдера — поведение классических схем, без исключения: компоненты
 * с чертами рендерятся и в тестах разметки, и в приложениях без
 * AprilThemeProvider, и там должны выглядеть как раньше.
 *
 * Оформление (рамки, кромки, фон фрейма) читайте не хуком, а CSS по
 * data-атрибутам <html> — оно так работает без мигания и в любом приложении.
 */
export const useThemeTraits = (): ThemeTraits =>
    useContext(ColorContext)?.traits ?? DEFAULT_THEME_TRAITS;
