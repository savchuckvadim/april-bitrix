'use client';

import { useEffect, useMemo, useState } from 'react';
import { clearFilling, isFillingClearable, type Composition, type CompositionCtx } from '@/modules/entities/composition';
import { canRestoreFilling, type ClearedFilling } from '../lib/clear-filling.util';

interface ClearFillingInput {
    composition: Composition | null;
    ctx: CompositionCtx | null;
    rowKey: string | null;
    /** Выполнить действие «Очистить»; возвращает записанный состав, null — действие не прошло */
    clear: () => Composition | null;
    /** Записать состав как есть, без правил */
    restore: (composition: Composition) => void;
}

/**
 * Кнопка «Очистить» и возврат: после очистки та же кнопка возвращает прежний
 * состав, пока менеджер не сделал следующего действия, не сменил строку или
 * комплект (canRestoreFilling). У ПРОФ кнопки нет (isFillingClearable).
 */
export const useClearFilling = ({ composition, ctx, rowKey, clear, restore }: ClearFillingInput) => {
    const [cleared, setCleared] = useState<ClearedFilling | null>(null);
    useEffect(() => {
        setCleared(null);
    }, [rowKey]);

    const canClear = useMemo(
        () => Boolean(composition && ctx && clearFilling(composition, ctx) !== composition),
        [composition, ctx],
    );
    const canRestore = canRestoreFilling(cleared, composition);

    return {
        visible: Boolean(ctx && isFillingClearable(ctx.complect)),
        canRestore,
        disabled: !canRestore && !canClear,
        run: () => {
            if (cleared && canRestore) {
                restore(cleared.before);
                setCleared(null);
                return;
            }
            const after = composition && clear();
            setCleared(after ? { before: composition, after } : null);
        },
    };
};

export type ClearFillingState = ReturnType<typeof useClearFilling>;
