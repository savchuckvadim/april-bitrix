'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useAppSelector } from '@/modules/app';
import {
    describeVariantDeleteResult,
    type ComplectVariantRecordDto,
} from '@/modules/entities/complect-variant';
import { selectHasNextPeriodBuild, selectIsCurrentPeriod } from '@/modules/entities/service-offer';
import type { ComplectVariantsState } from './use-complect-variants';

/**
 * Удаление одного варианта: окно подтверждения и уведомление по итогу.
 * Само удаление и его порядок живут в thunk слайса; здесь только то, что
 * видит менеджер.
 */
export const useVariantDelete = (
    record: ComplectVariantRecordDto,
    variants: ComplectVariantsState,
) => {
    const [confirming, setConfirming] = useState(false);
    const isNextPeriodAffected = useAppSelector(
        state => selectIsCurrentPeriod(state) && selectHasNextPeriodBuild(state),
    );
    const variantSmartId = record.variantSmartId;
    const title = variants.titleOf(record);

    const confirm = async () => {
        if (variantSmartId === null) return;
        // окно закрываем до запроса: после удаления строка уйдёт из списка
        setConfirming(false);
        const result = await variants.remove(variantSmartId);
        const notice = describeVariantDeleteResult(result, title);
        if (notice.kind === 'success') {
            toast.success(notice.text);
            return;
        }
        toast.error(notice.text, { duration: notice.durationMs });
    };

    return {
        title,
        /** Почему вариант не удалить: подсказка у недоступной кнопки; null — удалить можно */
        blocker: variants.deleteBlockerOf(variantSmartId),
        /** Запись у варианта одна на два периода: из начатого следующего он уйдёт тоже */
        isNextPeriodAffected,
        confirming,
        askConfirm: () => setConfirming(true),
        cancel: () => setConfirming(false),
        confirm,
    };
};
