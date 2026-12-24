'use client';

import { Label } from '@workspace/ui/components/label';
import { useProviderChoice } from '../hooks/use-provider-choice';
import { ProviderSelectControl } from './ProviderSelectControl';

/**
 * Выбор поставщика в колонке итога: подпись над полем во всю ширину, как у
 * выбора вариантов рядом. Длинное название в узкой колонке обрезается
 * многоточием, полное — в подсказке. Поставщик один — ничего не рисуем.
 */
export const ProviderChoice = () => {
    const provider = useProviderChoice();

    if (!provider.canChoose) return null;

    return (
        <div className="flex min-w-0 flex-col gap-1">
            <Label>Поставщик</Label>
            <ProviderSelectControl choice={provider} className="w-full" />
        </div>
    );
};
