'use client';

import { useCallback } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { hasAlternativeComplects } from '../../../../document-payload';
import { ALTERNATIVE_COMPLECTS_FIELD } from '../../../lib/offer-pdf-alternative-complects';
import { useComplectsComparisonField } from './use-complects-comparison-field';
import { useOfferPdfSettingsForm } from './use-offer-pdf-settings-form';

/**
 * Переключатель наполнения наборов для сравнения: виден, когда в сделке есть
 * набор для сравнения с наполнением, то есть есть что печатать. Включена
 * таблица сравнения — переключателя нет: наполнение второго комплекта печатается
 * вместе с ней. Скрытый переключатель настройку не стирает: она вернётся вместе
 * с такими наборами.
 */
export const useAlternativeComplectsField = () => {
    const { settings, setSetting } = useOfferPdfSettingsForm();
    const comparison = useComplectsComparisonField();
    const hasSets = useAppSelector(state => hasAlternativeComplects(state.rowSet.alternative));
    const visible = hasSets && !comparison.active;

    const change = useCallback((value: boolean) => setSetting('alternativeComplects', value), [setSetting]);

    return { visible, checked: settings.alternativeComplects, change, ...ALTERNATIVE_COMPLECTS_FIELD };
};
