'use client';

import { useProviderChoice } from '../hooks/use-provider-choice';
import { ProviderSelectControl } from './ProviderSelectControl';

/**
 * Поставщик документов компактным селектом в одну строку над сводкой, как
 * «Кол-во ОД» на шаге «Комплект»; поставщик один — ничего не рисуем.
 */
export const ProviderSelect = () => {
    const provider = useProviderChoice();

    if (!provider.canChoose) return null;

    return (
        <div className="flex min-w-0 items-center gap-3">
            <span className="shrink-0 text-sm text-muted-foreground">Поставщик</span>
            <ProviderSelectControl choice={provider} className="w-full" />
        </div>
    );
};
