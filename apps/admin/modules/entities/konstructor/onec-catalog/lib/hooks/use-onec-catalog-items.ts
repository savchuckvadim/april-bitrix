'use client';

import { useState } from 'react';
import type { OnecCatalogItem } from '../../model';
import { ONEC_CATALOG_PAGE_SIZE } from '../onec-catalog.consts';
import { hasRequisites } from '../onec-catalog-item.util';
import { useOnecCatalogPage, usePatchOnecCatalogItem } from './use-onec-catalog';

/**
 * Таблица элементов одного справочника: поиск (уходит по Enter или уходу
 * из поля), удалённые по флагу, страницы считает сервер. Любой новый фильтр
 * возвращает на первую страницу. Смена справочника пересоздаёт таблицу
 * целиком (ключ в родителе), поэтому фильтры здесь от справочника не зависят.
 */
export const useOnecCatalogItems = (portalId: number, catalog: string) => {
    const [search, setSearch] = useState('');
    const [includeRemoved, setIncludeRemoved] = useState(false);
    const [page, setPage] = useState(1);
    const [editing, setEditing] = useState<OnecCatalogItem | null>(null);

    const query = useOnecCatalogPage({
        portalId,
        catalog,
        search: search || undefined,
        includeRemoved,
        page,
        pageSize: ONEC_CATALOG_PAGE_SIZE,
    });
    const patch = usePatchOnecCatalogItem(portalId);
    const items = query.data?.items ?? [];

    return {
        search,
        changeSearch: (value: string) => {
            setSearch(value.trim());
            setPage(1);
        },
        includeRemoved,
        changeIncludeRemoved: (value: boolean) => {
            setIncludeRemoved(value);
            setPage(1);
        },
        pageInfo: query.data,
        setPage,
        items,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        showRequisites: hasRequisites(items),
        editing,
        startEdit: setEditing,
        stopEdit: () => setEditing(null),
        restore: (item: OnecCatalogItem) =>
            patch.mutate({ id: item.id, patch: { restore: true } }),
        restoringId:
            patch.isPending && patch.variables?.patch.restore
                ? patch.variables.id
                : null,
    };
};
