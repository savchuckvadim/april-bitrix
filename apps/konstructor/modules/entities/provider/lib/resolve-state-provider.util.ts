import type { RootState } from '@/modules/app/model/store';
import type { Provider } from '../model/dto';
import { readDealProviderName } from './deal-provider-name.util';
import { resolveCurrentProvider } from './resolve-current-provider.util';

/**
 * Поставщик сделки по состоянию. Выбранный в этой сессии (менеджер, откат
 * формы счёта) держится. Иначе: поле сделки → слепок сделки → текущий
 * (настройка пользователя) → первый в списке. Список пуст — null.
 */
export const resolveStateProvider = (state: RootState): Provider | null => {
    const { items, current, pinned } = state.documentProvider;
    if (pinned && current) return current;
    return resolveCurrentProvider(items, {
        dealName: readDealProviderName(state),
        snapshot: state.snapshot.provider,
        preferredId: current?.id ?? null,
    });
};

/** Поставщик, записанный в поле сделки; поле пусто или такого названия в списке нет — null. */
export const readDealProvider = (state: RootState): Provider | null => {
    const name = readDealProviderName(state);
    return name ? (state.documentProvider.items.find(provider => provider.name === name) ?? null) : null;
};

/** Портал загружен или упал: поле сделки прочитано или прочитано не будет. */
export const isPortalSettled = (state: Pick<RootState, 'portal'>): boolean =>
    state.portal.status === 'succeeded' || state.portal.status === 'failed';
