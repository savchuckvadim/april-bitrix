'use client';

import { useState } from 'react';
import type { PortalAppSettingValue } from '../../model';
import { formatSettingList, parseSettingList } from '../setting-list';
import {
    missingPicks,
    orderPickItems,
    type PickItem,
    togglePick,
} from '../setting-pick-list';

/** Сколько строк показывать без поиска: групп на портале бывают сотни. */
const LIST_LIMIT = 40;

interface PickListParams<T extends PickItem> {
    /** Действующее значение: коды через запятую либо null (не задано). */
    value: PortalAppSettingValue;
    onChange: (value: PortalAppSettingValue) => void;
    items: readonly T[];
    /** Список пришёл: до этого «нет на портале» было бы неправдой. */
    loaded: boolean;
    /** В настройке одно значение. */
    single: boolean;
}

/** Состояние выбора: поиск, видимые строки, отметки и пропавшие значения. */
export const usePickList = <T extends PickItem>({
    value,
    onChange,
    items,
    loaded,
    single,
}: PickListParams<T>) => {
    const [query, setQuery] = useState('');
    const selected = parseSettingList(value);
    const picked = new Set(selected);
    const ordered = orderPickItems(items, picked, query);
    const shown = ordered.slice(0, Math.max(LIST_LIMIT, picked.size));

    return {
        query,
        setQuery,
        selected,
        picked,
        shown,
        hiddenCount: ordered.length - shown.length,
        missing: loaded ? missingPicks(selected, items) : [],
        toggle: (id: string, isPicked: boolean) =>
            onChange(
                formatSettingList(togglePick(selected, id, isPicked, single)),
            ),
    };
};
