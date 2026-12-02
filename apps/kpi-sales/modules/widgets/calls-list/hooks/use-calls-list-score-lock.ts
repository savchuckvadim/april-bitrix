'use client';

import { useEffect, useRef } from 'react';
import {
    callsListScorelessPatch,
    type CallsListPatch,
    type CallsListQuery,
} from '@/modules/entities/calls-list';

/**
 * Оценки скрыты видом разбора портала, а в фильтрах (из старой ссылки или
 * закладки) остались границы оценки или порядок по оценке: сервер их уже не
 * применяет, а в интерфейсе их не видно и не снять — убираем одной правкой.
 * Работает только на ответе под текущие фильтры (`settled`). Для одного и
 * того же входа правка уходит один раз.
 */
export const useCallsListScoreLock = (
    query: CallsListQuery,
    hideScores: boolean,
    settled: boolean,
    update: (patch: CallsListPatch) => void,
): void => {
    const applied = useRef<string | null>(null);

    useEffect(() => {
        if (!settled || !hideScores) return;
        const patch = callsListScorelessPatch(query);
        if (patch === null) {
            applied.current = null;
            return;
        }
        const input = `${query.scoreMin}|${query.scoreMax}|${query.sort}`;
        if (applied.current === input) return;
        applied.current = input;
        update(patch);
    }, [query, hideScores, settled, update]);
};
