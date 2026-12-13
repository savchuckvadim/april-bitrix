'use client';

import { useCallback, useMemo, useState } from 'react';
import type { DigestMetricCode } from '@/modules/entities/digest';
import { useDigestHiddenColumns } from '@/modules/feature/ui-settings';
import {
    tableColumnOptions,
    toggleHiddenColumn,
    visibleTableColumns,
} from '../lib/digest-table.util';

/**
 * Настройка колонок таблицы: видимые колонки (во всех вкладках таблицы),
 * пункты списка с галочками, «Показать все». Выбор — свой у каждого
 * пользователя, хранится в его UI-настройках.
 */
export const useDigestColumns = (tasksShown: boolean) => {
    const { hiddenColumns, setHiddenColumns } = useDigestHiddenColumns();
    const [open, setOpen] = useState(false);

    const columns = useMemo(
        () => visibleTableColumns(tasksShown, hiddenColumns),
        [tasksShown, hiddenColumns],
    );
    const options = useMemo(
        () => tableColumnOptions(tasksShown, hiddenColumns),
        [tasksShown, hiddenColumns],
    );
    const toggle = useCallback(
        (code: DigestMetricCode) => setHiddenColumns(toggleHiddenColumn(hiddenColumns, code)),
        [hiddenColumns, setHiddenColumns],
    );
    const showAll = useCallback(() => setHiddenColumns([]), [setHiddenColumns]);

    return {
        columns,
        options,
        hiddenCount: options.filter(option => !option.visible).length,
        toggle,
        showAll,
        open,
        setOpen,
    };
};

export type DigestColumnSettings = ReturnType<typeof useDigestColumns>;
