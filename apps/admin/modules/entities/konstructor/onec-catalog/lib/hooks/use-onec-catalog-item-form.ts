'use client';

import { useState } from 'react';
import type { OnecCatalogItem } from '../../model';
import { itemFormIssue, itemFormOf, itemPatchOf } from '../onec-catalog-item.util';
import { usePatchOnecCatalogItem } from './use-onec-catalog';

/**
 * Форма правки элемента. Начальные значения берутся из элемента один раз:
 * форма пересоздаётся на каждый элемент (ключ в диалоге). Закрывается
 * только после ответа бэка — на ошибке остаётся открытой с введённым.
 */
export const useOnecCatalogItemForm = (
    portalId: number,
    item: OnecCatalogItem,
    onDone: () => void,
) => {
    const [form, setForm] = useState(() => itemFormOf(item));
    const mutation = usePatchOnecCatalogItem(portalId);
    const issue = itemFormIssue(form);
    const patch = itemPatchOf(item, form);

    return {
        form,
        setName: (name: string) => setForm(current => ({ ...current, name })),
        setCode: (code: string) => setForm(current => ({ ...current, code })),
        issue,
        isSaving: mutation.isPending,
        canSave: issue === null && patch !== null && !mutation.isPending,
        save: () => {
            if (issue !== null || patch === null) return;
            mutation.mutate({ id: item.id, patch }, { onSuccess: onDone });
        },
    };
};
