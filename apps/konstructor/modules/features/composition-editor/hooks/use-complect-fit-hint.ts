'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import type { Composition, CompositionCtx } from '@/modules/entities/composition';
import {
    explainRefsRebuildFailure,
    rebuildRowWithRefs,
    rowSetActions,
    selectRowSetContext,
    type KRow,
} from '@/modules/entities/row-set';
import { complectFitKey, describeComplectFit, formatComplectFit } from '../lib/complect-fit-hint.util';

/**
 * Универсальная линейка: отмеченные блоки подходят другому комплекту, чем
 * выбранный. «Выбрать» меняет только комплект (блоки остаются), «Оставить»
 * скрывает подсказку для этой пары комплектов. Автосмены нет.
 */
export const useComplectFitHint = (row: KRow | null, composition: Composition | null, ctx: CompositionCtx | null) => {
    const dispatch = useAppDispatch();
    const context = useAppSelector(selectRowSetContext);
    const [dismissed, setDismissed] = useState<string[]>([]);

    const hint = useMemo(
        () => (composition && ctx ? describeComplectFit(composition, ctx) : null),
        [composition, ctx],
    );
    const key = hint && row ? complectFitKey(row.key, hint) : null;
    const visible = hint && key && !dismissed.includes(key) ? hint : null;

    const accept = () => {
        if (!row || !ctx || !visible) return;
        const next = { complectCode: visible.target.code };
        const rebuilt = rebuildRowWithRefs(ctx.catalog, context, row, next, { keepComposition: true });
        if (!rebuilt) {
            toast.error(explainRefsRebuildFailure(ctx.catalog, context, row, next));
            return;
        }
        dispatch(rowSetActions.upsertRow(rebuilt));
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
