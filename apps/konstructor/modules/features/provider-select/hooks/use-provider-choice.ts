'use client';

import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { useChooseProvider } from './use-choose-provider';

/** Поставщик документов: от него реквизиты КП/договора и налог в ценах. */
export const useProviderChoice = () => {
    const items = useAppSelector(state => state.documentProvider.items);
    const current = useAppSelector(state => state.documentProvider.current);
    const status = useAppSelector(state => state.documentProvider.status);
    const choose = useChooseProvider();

    return {
        options: items.map(provider => ({ value: provider.id, label: provider.name })),
        currentId: current?.id ?? null,
        currentName: current?.name ?? null,
        // список ещё в пути: место под поставщика держит скелетон
        isLoading: !items.length && (status === 'idle' || status === 'loading'),
        hasProviders: items.length > 0,
        // один поставщик — выбирать нечего
        canChoose: items.length > 1,
        set: choose,
    };
};

/** Выбор поставщика для полей выбора: варианты, текущий и действие. */
export type ProviderChoiceModel = ReturnType<typeof useProviderChoice>;
