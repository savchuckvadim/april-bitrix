'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import type { ChoiceChipOption } from '@workspace/april-ui/fields';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import {
    getComplectIcon,
    getComplectTone,
    selectCatalog,
} from '@/modules/entities/catalog';
import {
    reselectedComplectComposition,
    shouldKeepCompositionOnComplectChange,
} from '@/modules/entities/composition';
import {
    changeRowRefsInSet,
    contractChangeNotice,
    explainRefsRebuildFailure,
    rowSetActions,
    selectGeneralSet,
    selectMainRow,
    selectRowSetContext,
} from '@/modules/entities/row-set';
import {
    ROUTE_KONSTRUCTOR,
    useKonstructorNavigation,
} from '@/modules/shared/lib/routing';

/**
 * Шаг «Комплект»: комплекты линейки главной строки чипами (узко, внимание —
 * на наполнении) и наполнение главной строки. Смена комплекта — пересборка
 * строки (changeRowRefsInSet: подставленный цепочкой сброса договор получает
 * весь основной набор): наполнение нового комплекта по умолчанию, а в
 * универсальной линейке собранный менеджером состав остаётся, меняется только
 * комплект (решение только этого экрана, остальные места пересобирают состав).
 * Нажатие на «Максимум» всегда отмечает весь его набор: с собранным составом —
 * добавлением к нему, без него — умолчаниями «Максимума», повторное нажатие на
 * уже выбранный «Максимум» — тем же добавлением. «Максимум. Вся Россия» так же
 * отмечает набор «Максимума» и все регионы каталога.
 */
export const useComplectBuilder = () => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    const catalog = useAppSelector(selectCatalog);
    const context = useAppSelector(selectRowSetContext);
    const mainRow = useAppSelector(selectMainRow);
    const general = useAppSelector(selectGeneralSet);

    // экран наполнения открыт: наполнение смотрели. Пометка «по умолчанию» (быстрый счёт)
    // снимается, а экспресс-счёт после возврата с «Комплекта» её уже не ставит
    const isReviewPending = context.compositionReviewed !== true;
    useEffect(() => {
        if (isReviewPending) dispatch(rowSetActions.setContext({ compositionReviewed: true }));
    }, [dispatch, isReviewPending]);

    const current = mainRow?.refs.complectCode
        ? (catalog.complects.byCode[mainRow.refs.complectCode] ?? null)
        : null;

    const complectOptions: ChoiceChipOption[] = (
        current ? catalog.complects[current.type] : []
    ).map(complect => ({
        value: complect.code,
        label: complect.title,
        icon: getComplectIcon(complect.code),
        tone: getComplectTone(complect.code),
    }));

    const selectComplect = (complectCode: string) => {
        if (!mainRow) return;
        const target = catalog.complects.byCode[complectCode];
        if (!target) {
            toast.error(explainRefsRebuildFailure(catalog, context, mainRow, { complectCode }));
            return;
        }
        // повторное нажатие на выбранный «Максимум» (и «Вся Россия») снова отмечает весь набор
        const reselected =
            current?.code === target.code && mainRow.composition
                ? reselectedComplectComposition(mainRow.composition, target, catalog, context.regionCode)
                : null;
        if (reselected) {
            // без региона состав не трогаем: тот же тост, что у обычной смены комплекта
            if (!context.regionCode) {
                toast.error(explainRefsRebuildFailure(catalog, context, mainRow, { complectCode }));
                return;
            }
            dispatch(rowSetActions.setRowComposition({ setId: mainRow.setId, key: mainRow.key, composition: reselected }));
            return;
        }
        // на этом экране собранный в универсальной линейке состав не сбрасывается
        const keepComposition = shouldKeepCompositionOnComplectChange(mainRow.composition, current, target, catalog);
        const change = changeRowRefsInSet(catalog, context, general, mainRow, { complectCode }, { keepComposition });
        if (!change.ok) {
            toast.error(change.message);
            return;
        }
        dispatch(rowSetActions.upsertSetRows({ setId: change.setId, rows: change.rows }));
        if (change.contract?.setWide) {
            toast.info(contractChangeNotice(catalog, change.contract, 'complect'));
        }
    };

    return {
        mainRow,
        complectOptions,
        currentComplectCode: current?.code ?? null,
        selectComplect,
        toParams: () => nav.to(ROUTE_KONSTRUCTOR.PARAMS),
    };
};
