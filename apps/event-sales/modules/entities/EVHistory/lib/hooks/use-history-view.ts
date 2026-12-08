'use client';

import { useMemo, useState } from 'react';
import type { SectionStatus } from '@/modules/shared/SectionState';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { EVHistoryRecord } from '../../model/history-record.type';
import {
    buildHistoryEntityGroups,
    byDateDesc,
    type HistoryEntityGroup,
} from '../history-groups';

export type { HistoryEntityGroup } from '../history-groups';

/** Режим группировки ленты (as const — литеральные типы). */
export const EHistoryViewMode = {
    ENTITY: 'entity',
    DATE: 'date',
} as const;

export type HistoryViewMode =
    (typeof EHistoryViewMode)[keyof typeof EHistoryViewMode];

export interface HistoryView {
    status: SectionStatus;
    isListMissing: boolean;
    isEmpty: boolean;
    mode: HistoryViewMode;
    setMode: (mode: HistoryViewMode) => void;
    /** «По сущностям»: группы в порядке приоритета, повторы схлопнуты. */
    entityGroups: HistoryEntityGroup[];
    /** «По датам»: все уникальные записи, свежие сверху. */
    dateRecords: EVHistoryRecord[];
    /**
     * Режим, который РЕАЛЬНО отрисуется. Отличается от выбранного, когда
     * группировать не по чему: записи есть, а групп нет.
     */
    effectiveMode: HistoryViewMode;
}

/**
 * Готовые данные для карточки истории: группировки, дедуп повторов, сортировка.
 * Компоненты ничего не вычисляют — только рисуют (правило front-refactor).
 */
export const useHistoryView = (): HistoryView => {
    const status = useAppSelector(s => s.eventHistory.status);
    const isListMissing = useAppSelector(s => s.eventHistory.isListMissing);
    const records = useAppSelector(s => s.eventHistory.records);
    const groups = useAppSelector(s => s.eventHistory.groups);
    const [mode, setMode] = useState<HistoryViewMode>(EHistoryViewMode.ENTITY);

    const entityGroups = useMemo<HistoryEntityGroup[]>(
        () => buildHistoryEntityGroups(groups, records),
        [groups, records],
    );

    const dateRecords = useMemo<EVHistoryRecord[]>(
        () =>
            Object.values(records).sort(byDateDesc),
        [records],
    );

    // Записи есть, а групп нет — показываем ленту по датам. Иначе выходило
    // «История (5)» с пустым телом: счётчик считал записи, а рисовались
    // группы, которых не было.
    const hasGroupedRecords = entityGroups.some(
        item => item.records.length > 0,
    );

    return {
        status,
        isListMissing,
        isEmpty: dateRecords.length === 0,
        mode,
        setMode,
        entityGroups,
        dateRecords,
        effectiveMode:
            mode === EHistoryViewMode.ENTITY && !hasGroupedRecords
                ? EHistoryViewMode.DATE
                : mode,
    };
};
