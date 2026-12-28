'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import type { RootState } from '@/modules/app';
import { getComplectRuleFlags, selectCatalog } from '@/modules/entities/catalog';
import {
    applyAction,
    checkComplectWeight,
    describeLtPackets,
    isBlocking,
    validateComposition,
    type CompositionAction,
    type CompositionCtx,
    type RuleResult,
    type RuleViolation,
} from '@/modules/entities/composition';
import { rowSetActions, setTermMonths, type KRow } from '@/modules/entities/row-set';
import { toggleSectionItem, type SectionKind } from '../lib/composition-sections.util';
import { describeLtPacketLines } from '../lib/lt-packet-line.util';
import { selectAlertLevels } from '../model/CompositionViewSlice';
import { useClearFilling } from './use-clear-filling';
import { useCompositionRegions } from './use-composition-regions';
import { useCompositionSections } from './use-composition-sections';
import { useCompositionView } from './use-composition-view';
import { useComplectFitHint } from './use-complect-fit-hint';

/**
 * Редактор наполнения ПЕРЕДАННОЙ строки — любой garant-строки любого сета
 * (снятие легаси-ограничения «наполнение только у главного товара»): на шаге
 * «Комплект» — главная строка, на «Ценах» — строка из своей карточки.
 * Чекбоксы гоняются через rules-engine (applyAction); в free-режиме правила
 * не принуждают, только подсвечивают.
 *
 * `write` — куда писать результат: без него сразу в сборку (панель шага
 * «Комплект»), с ним — в черновик окна (use-composition-draft).
 */
export const useCompositionEditor = (
    row: KRow | null,
    write?: (next: NonNullable<KRow['composition']>) => void,
) => {
    const dispatch = useAppDispatch();
    const catalog = useAppSelector(selectCatalog);
    // текущий регион сборки — тумблер «Региональное законодательство» тянет его в состав
    const regionCode = useAppSelector(state => state.rowSet.context.regionCode);
    // сервисному отделу открыт средний пакет LT-other (вес 4)
    const serviceDepartment = useAppSelector(state =>
        Boolean(state.rowSet.context.serviceDepartment),
    );
    // набор строки: срок сделки (правило академии)
    const set = useAppSelector((state: RootState) =>
        !row
            ? null
            : state.rowSet.general.id === row.setId
              ? state.rowSet.general
              : (state.rowSet.alternative.find(item => item.id === row.setId) ?? null),
    );
    // автоправки последнего действия — до следующего действия или смены строки/комплекта
    const [autoFixes, setAutoFixes] = useState<string[]>([]);
    const view = useCompositionView();
    // строгость предупреждений: личная сотрудника или портальная для отдела
    const levels = useAppSelector(selectAlertLevels);
    const sections = useCompositionSections(
        catalog,
        row?.composition ?? null,
        view.showWeights,
        view.mode === 'classic',
    );

    const composition = row?.composition ?? null;
    const complect = composition
        ? (catalog.complects.byCode[composition.complectCode] ?? null)
        : null;
    const rowKey = row?.key ?? null;
    const complectCode = composition?.complectCode ?? null;
    useEffect(() => {
        setAutoFixes([]);
    }, [rowKey, complectCode]);

    const termMonths = set ? setTermMonths(set, catalog) : null;
    const ctx: CompositionCtx | null = useMemo(
        () => (complect ? { complect, catalog, regionCode, serviceDepartment, termMonths } : null),
        [complect, catalog, regionCode, serviceDepartment, termMonths],
    );

    // нарушения — всегда по текущему составу: смена комплекта, восстановленный
    // слепок и правка из карточки строки подсвечиваются без «залипшего» сообщения
    const violations: RuleViolation[] = useMemo(
        () => (composition && ctx ? validateComposition(composition, ctx) : []),
        [composition, ctx],
    );

    const ltPackets = useMemo(
        () => (composition && ctx ? describeLtPackets(composition, ctx) : []),
        [composition, ctx],
    );
    const ltLines = useMemo(() => (ctx ? describeLtPacketLines(ltPackets, ctx) : []), [ltPackets, ctx]);
    const writeComposition = (next: NonNullable<KRow['composition']>) => {
        if (!row) return;
        if (write) {
            write(next);
            return;
        }
        dispatch(
            rowSetActions.setRowComposition({
                setId: row.setId,
                key: row.key,
                composition: next,
            }),
        );
    };

    const [blocked, setBlocked] = useState<RuleViolation[]>([]);
    useEffect(() => {
        setBlocked([]);
    }, [rowKey, complectCode]);

    const runAction = (action: CompositionAction): RuleResult | null => {
        if (!composition || !ctx) return null;
        const result = applyAction(composition, action, ctx);
        setAutoFixes(result.autoFixes);
        // блокирующее нарушение действия — состав не изменился, но причину показать надо
        setBlocked(result.violations.filter(isBlocking));
        writeComposition(result.composition);
        return result;
    };

    /** false — действие отклонено блокирующим нарушением: состав прежний, причина в messages.blocked */
    const applyComposition = (action: CompositionAction): boolean => {
        const result = runAction(action);
        return result !== null && !result.violations.some(isBlocking);
    };

    const clearing = useClearFilling({
        composition,
        ctx,
        rowKey,
        clear: () => runAction({ kind: 'clearFilling' })?.composition ?? null,
        restore: previous => {
            setAutoFixes([]);
            setBlocked([]);
            writeComposition(previous);
        },
    });

    const toggleMode = () => {
        if (!composition) return;
        writeComposition({
            ...composition,
            mode: composition.mode === 'rules' ? 'free' : 'rules',
        });
    };

    const weightCheck =
        composition && complect
            ? checkComplectWeight(composition, { complect, catalog, regionCode })
            : null;
    const regions = useCompositionRegions(catalog, composition, regionCode);
    const complectFit = useComplectFitHint(row, composition, ctx);

    return {
        row,
        composition,
        catalog,
        /** Регион клиента: носитель регионального блока по умолчанию */
        clientRegionCode: regionCode,
        regions,
        /** Линейка выбранного комплекта: у универсальной вес только справка */
        complectType: complect?.type ?? null,
        /** Отмеченные блоки подходят другому комплекту универсальной линейки: тихая подсказка */
        complectFit,
        sections,
        view,
        ltPackets,
        /** Полоса пакетов LT над списком сервисов */
        ltLines,
        /** СТАР встроен в комплект и не переключается */
        starLocked: Boolean(complect && getComplectRuleFlags(complect).withStar),
        freeMode: composition?.mode === 'free',
        applyComposition,
        toggleItem: (kind: SectionKind, code: string, next: boolean) =>
            applyComposition(toggleSectionItem(kind, code, next)),
        toggleMode,
        /** «Очистить» наполнение и возврат снятого */
        clearing,
        /** Что сказать менеджеру: живые нарушения + отказ последнего действия + автоправки */
        messages: { violations, blocked, autoFixes, levels },
        weightCheck,
    };
};

export type CompositionEditorState = ReturnType<typeof useCompositionEditor>;
