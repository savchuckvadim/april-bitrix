'use client';

import { useEffect, useMemo, useState } from 'react';
import { useStore } from 'react-redux';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector, type RootState } from '@/modules/app';
import {
    resolveRefsForBuildParams,
    resolveSupply,
    selectCatalog,
    type ComplectType,
    type SupplyKind,
} from '@/modules/entities/catalog';
import {
    countRowsWithRegion,
    rowSetActions,
    selectAlternativeSets,
    selectGeneralSet,
    selectMainRow,
    selectRowSetContext,
    type BuildParamsDraft,
} from '@/modules/entities/row-set';
import type { SummaryFact } from '@/modules/features/build-summary';
import { fullBuildFromParams, useKonstructorNavigation } from '@/modules/shared/lib/routing';
import {
    COMPLECT_TYPE_OPTIONS,
    SUPPLY_KIND_OPTIONS,
} from '../lib/build-params-options';
import { buildParamsChangeNotice, planBuildParamsApply } from '../lib/build-params-apply.util';
import { initialParamsDraft } from '../lib/params-draft.util';
import { buildRegionChangeNotice } from '../lib/region-change-notice.util';

export interface UseBuildParamsParams {
    /** Полный поток, экспресс-счёт можно начать: что сделать после применения параметров */
    onToInvoice?: () => void;
}

/**
 * Шаг «Параметры»: регион, линейка, вид доступа. Черновик стартует с текущей
 * сборки (открыли существующую сделку — видно, что выбрано) или с черновика,
 * переданного с экспресс-счёта. «Далее» применяет его к главной строке:
 * совместимое сохраняется, остальное — по матрице совместимости
 * (resolveRefsForBuildParams). Вид доступа и договор в основном наборе общие:
 * новый вид доступа и договор получают все его товары (planBuildParamsApply),
 * не собрался у кого-то — «Далее» не проходит. У экспресс-счёта «К полной
 * сборке» применяет черновик так же; не применился — передаёт его экрану
 * полного потока. «Сразу к счёту» (полный поток, `onToInvoice`) применяет
 * черновик и, если он применился, уводит на экспресс-счёт.
 */
export const useBuildParams = ({ onToInvoice }: UseBuildParamsParams = {}) => {
    const dispatch = useAppDispatch();
    const store = useStore<RootState>();
    const nav = useKonstructorNavigation();
    const catalog = useAppSelector(selectCatalog);
    const context = useAppSelector(selectRowSetContext);
    const mainRow = useAppSelector(selectMainRow);
    const general = useAppSelector(selectGeneralSet);
    const alternative = useAppSelector(selectAlternativeSets);

    // переданный черновик забирается один раз: экран, который его отдал, сам его не подхватит
    const [handedDraft] = useState(() => store.getState().rowSet.paramsDraft);
    const [draft, setDraft] = useState<BuildParamsDraft>(() =>
        initialParamsDraft(handedDraft, {
            regionCode: context.regionCode,
            complectType:
                catalog.complects.byCode[mainRow?.refs.complectCode ?? '']?.type ??
                'prof',
            supplyKind:
                resolveSupply(catalog, mainRow?.refs.supplyCode ?? '')?.type ??
                'internet',
        }),
    );
    useEffect(() => {
        if (handedDraft) dispatch(rowSetActions.setParamsDraft(null));
    }, [dispatch, handedDraft]);

    const refs = useMemo(
        () => resolveRefsForBuildParams(catalog, draft, mainRow?.refs ?? null),
        [catalog, draft, mainRow],
    );

    const facts: SummaryFact[] = [
        {
            label: 'Регион',
            value:
                catalog.regions.byCode[draft.regionCode ?? '']?.title ??
                'не выбран',
        },
        {
            label: 'Линейка',
            value:
                COMPLECT_TYPE_OPTIONS.find(
                    option => option.value === draft.complectType,
                )?.title ?? '—',
        },
        {
            label: 'Доступ',
            value:
                SUPPLY_KIND_OPTIONS.find(
                    option => option.value === draft.supplyKind,
                )?.title ?? '—',
        },
    ];

    const apply = (): boolean => {
        if (!draft.regionCode || !refs) return false;
        const previousRegion = context.regionCode;
        const isRegionChanged = Boolean(previousRegion && previousRegion !== draft.regionCode);
        // строки собираются до setContext: составы уже на новом регионе клиента,
        // иначе запись ниже вернула бы в них прежний регион
        const plan = planBuildParamsApply({
            catalog,
            context,
            general,
            mainRow,
            regionCode: draft.regionCode,
            supplyKind: draft.supplyKind,
            refs,
        });
        if (!plan.ok) {
            if (plan.message) toast.error(plan.message);
            return false;
        }
        const affectedRows =
            previousRegion && isRegionChanged
                ? countRowsWithRegion([general, ...alternative], previousRegion)
                : 0;
        dispatch(rowSetActions.setContext({ regionCode: draft.regionCode }));
        dispatch(rowSetActions.upsertSetRows({ setId: plan.change.setId, rows: plan.change.rows }));
        dispatch(rowSetActions.selectRow(plan.mainKey));
        const notice = buildParamsChangeNotice(catalog, general, plan.change);
        if (notice) toast.info(notice);
        if (previousRegion && affectedRows > 0) {
            toast.info(buildRegionChangeNotice(catalog, previousRegion, draft.regionCode));
        }
        return true;
    };

    return {
        draft,
        facts,
        setRegion: (regionCode: string) =>
            setDraft(prev => ({ ...prev, regionCode })),
        setComplectType: (complectType: ComplectType) =>
            setDraft(prev => ({ ...prev, complectType })),
        setSupplyKind: (supplyKind: SupplyKind) =>
            setDraft(prev => ({ ...prev, supplyKind })),
        canApply: Boolean(draft.regionCode && refs),
        isUnavailable: !refs,
        apply,
        // применился — строка уже несёт параметры; нет — черновик уходит экрану параметров полного потока
        toFullBuild: () => {
            const handoff = fullBuildFromParams(apply(), draft);
            if (handoff.draft) dispatch(rowSetActions.setParamsDraft(handoff.draft));
            nav.to(handoff.route);
        },
        toInvoice: onToInvoice
            ? () => {
                  if (apply()) onToInvoice();
              }
            : null,
    };
};
