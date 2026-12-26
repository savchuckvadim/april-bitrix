'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import type { Composition, CompositionCtx } from '@/modules/entities/composition';
import {
    changeRowRefsInSet,
    contractChangeNotice,
    rowSetActions,
    selectRowSetContext,
    selectSetById,
    type KRow,
} from '@/modules/entities/row-set';
import { complectFitKey, describeComplectFit, formatComplectFit } from '../lib/complect-fit-hint.util';

/**
 * Универсальная линейка: отмеченные блоки подходят другому комплекту, чем
 * выбранный. «Выбрать» меняет только комплект (блоки остаются), «Оставить»
 * скрывает подсказку для этой пары комплектов. Автосмены нет. Договор в
 * наборе общий: если комплект потянул другой договор, его получает весь набор.
 */
export const useComplectFitHint = (row: KRow | null, composition: Composition | null, ctx: CompositionCtx | null) => {
    const dispatch = useAppDispatch();
    const context = useAppSelector(selectRowSetContext);
    const set = useAppSelector(state => (row ? selectSetById(state, row.setId) : null));
    const [dismissed, setDismissed] = useState<string[]>([]);

    const hint = useMemo(
        () => (composition && ctx ? describeComplectFit(composition, ctx) : null),
        [composition, ctx],
    );
    const key = hint && row ? complectFitKey(row.key, hint) : null;
    const visible = hint && key && !dismissed.includes(key) ? hint : null;

    const accept = () => {
        if (!row || !set || !ctx || !visible) return;
        const next = { complectCode: visible.target.code };
        const change = changeRowRefsInSet(ctx.catalog, context, set, row, next, { keepComposition: true });
        if (!change.ok) {
            toast.error(change.message);
            return;
        }
        dispatch(rowSetActions.upsertSetRows({ setId: change.setId, rows: change.rows }));
        if (change.contract?.setWide) {
            toast.info(contractChangeNotice(ctx.catalog, change.contract, 'complect'));
        }
    };

    return {
        hint: visible,
        text: visible ? formatComplectFit(visible) : null,
        accept,
        keep: () => {
            if (key) setDismissed(prev => [...prev, key]);
        },
    };
};
