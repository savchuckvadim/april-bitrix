'use client';

import { useCallback } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectComparisonPair } from '../../../../offer-document';
import { COMPLECTS_COMPARISON_FIELD, COMPLECTS_COMPARISON_HINTS } from '../../../lib/offer-pdf-comparison';
import { useOfferPdfSettingsForm } from './use-offer-pdf-settings-form';

/**
 * Переключатель таблицы сравнения: виден, когда сравнивать есть что, то есть в
 * сборке один набор для сравнения или в сделке ровно два варианта без таких
 * наборов (selectComparisonPair). Скрытый переключатель настройку не стирает.
 */
export const useComplectsComparisonField = () => {
    const { settings, setSetting } = useOfferPdfSettingsForm();
    const kind = useAppSelector(state => selectComparisonPair(state)?.kind ?? null);

    const change = useCallback((value: boolean) => setSetting('complectsComparison', value), [setSetting]);

    return {
        ...COMPLECTS_COMPARISON_FIELD,
        visible: kind !== null,
        hint: kind ? COMPLECTS_COMPARISON_HINTS[kind] : '',
        /** Таблица включена и печатается: наполнение второго комплекта идёт вместе с ней */
        active: kind !== null && settings.complectsComparison,
        checked: settings.complectsComparison,
        change,
    };
};
