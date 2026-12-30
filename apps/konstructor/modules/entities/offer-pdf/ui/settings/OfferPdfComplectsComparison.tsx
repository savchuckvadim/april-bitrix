'use client';

import { SwitchField } from '@workspace/april-ui/fields';
import { useComplectsComparisonField } from './hooks/use-complects-comparison-field';

/** Печатать ли таблицу сравнения двух комплектов; сравнивать нечего — переключателя нет */
export const OfferPdfComplectsComparison = () => {
    const field = useComplectsComparisonField();
    if (!field.visible) return null;
    return (
        <SwitchField id={field.id} label={field.label} hint={field.hint} checked={field.checked} onChange={field.change} />
    );
};
