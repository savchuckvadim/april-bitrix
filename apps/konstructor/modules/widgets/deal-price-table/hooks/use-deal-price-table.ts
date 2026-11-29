'use client';

import { useAppSelector } from '@/modules/app';
import {
    selectSnapshotStatus,
    selectSnapshotWarnings,
} from '@/modules/entities/snapshot';
import { useDealSummaryActions } from '@/modules/features/deal-send';

/**
 * Что сделка добавляет к шагу «Цены»: вспоминание слепка и его замечания, а
 * также поведение «Итога» (со сделкой «Далее» переходит сразу и сохраняет её в
 * фоне, без сделки «Создать сделку» вместо «Далее»).
 */
export const useDealPriceTable = () => {
    const snapshotStatus = useAppSelector(selectSnapshotStatus);
    const snapshotWarnings = useAppSelector(selectSnapshotWarnings);
    const summary = useDealSummaryActions();

    return {
        isRestoring: snapshotStatus === 'loading',
        snapshotWarnings,
        summary,
    };
};
