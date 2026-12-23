'use client';

import { ProviderSelectControl, useProviderChoice } from '@/modules/features/provider-select';

/**
 * Поставщик в шапке цен (от него налог, пересчёт — слушатель): тот же
 * компактный чип, что у соседних полей, длинное название — многоточием и
 * подсказкой. Скрыт, пока список пуст.
 */
export const ProviderField = () => {
    const provider = useProviderChoice();

    if (!provider.hasProviders) return null;

    return (
        <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
            Поставщик
            <ProviderSelectControl choice={provider} className="h-7 w-36 gap-1 border-dashed px-2 text-xs" />
        </label>
    );
};
