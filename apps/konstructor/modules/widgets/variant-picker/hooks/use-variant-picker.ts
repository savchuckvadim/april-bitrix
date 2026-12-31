'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app';
import {
    COMPLECT_VARIANT_STAGE_TITLE,
    COMPLECT_VARIANT_STAGE_TONE,
    type ComplectVariantRecordDto,
} from '@/modules/entities/complect-variant';
import { selectSnapshotRestored } from '@/modules/entities/snapshot';
import {
    useComplectVariants,
    useNewVariant,
    useOpenVariantConfirm,
} from '@/modules/features/complect-variant-select';
import { saveDealIfChanged } from '@/modules/features/deal-send';
import { useCurrentPeriodGuard } from '@/modules/features/service-period';
import {
    ROUTE_KONSTRUCTOR,
    useKonstructorNavigation,
} from '@/modules/shared/lib/routing';
import { pickerDescription } from '../lib/picker-description.util';

/**
 * Выбор варианта КП: открыть один из вариантов, продолжить сборку, которая ни к
 * какому варианту не привязана, или начать новый вариант. На вход экран
 * попадает, когда однозначного варианта нет, и из шапки кнопкой «Варианты».
 * Список не загрузился — его загружают ещё раз здесь же.
 */
export const useVariantPicker = () => {
    const dispatch = useAppDispatch();
    const variants = useComplectVariants();
    const isSnapshotRestored = useAppSelector(selectSnapshotRestored);
    const hasRows = useAppSelector(state => state.rowSet.general.rows.length > 0);
    const newVariant = useNewVariant();
    const nav = useKonstructorNavigation();
    const guard = useCurrentPeriodGuard('variant');
    const openConfirm = useOpenVariantConfirm();

    const items = variants.records.map(record => {
        const stage = variants.stageOf(record.variantSmartId);
        const isOpen = record.variantSmartId === variants.openVariantSmartId;
        // подсказка из настроек сделки помечает плитку, пока вариант не активен
        const isLastOpened =
            !isOpen && record.variantSmartId === variants.lastOpenVariantSmartId;
        return {
            key: String(record.id),
            record,
            title: variants.titleOf(record),
            stageTitle: COMPLECT_VARIANT_STAGE_TITLE[stage],
            stageTone: COMPLECT_VARIANT_STAGE_TONE[stage],
            isOpen,
            note: isOpen
                ? 'Сейчас редактируется'
                : isLastOpened
                  ? 'Открывали в прошлый раз'
                  : undefined,
        };
    });

    // «Цены» остаются в стороне: поля и товары выбранной сборки уходят в сделку здесь
    const toDocument = () => {
        dispatch(saveDealIfChanged());
        nav.to(ROUTE_KONSTRUCTOR.DOCUMENT);
    };

    // открытый вариант становится сборкой сделки: в текущем периоде его подтвердили в окне
    const open = async (record: ComplectVariantRecordDto) => {
        if (!(await variants.open(record))) return;
        dispatch(saveDealIfChanged({ isConfirmed: true }));
        nav.to(ROUTE_KONSTRUCTOR.DOCUMENT);
    };

    return {
        variants,
        description: pickerDescription(variants.status, items.length),
        // копировать нечего, пока сборки нет; без списка неизвестны и настройки сделки,
        // а копия записала бы вместо них свои
        canCopy: hasRows && variants.status !== 'error',
        items,
        isBusy: variants.isBusy,
        areDetailsLoading: variants.areDetailsLoading,
        error: variants.error,
        // список не загрузился: кнопка загружает его ещё раз
        reload: variants.status === 'error' ? variants.reload : null,
        // сборка без варианта: правки из неё идут только в сделку
        hasUnboundBuild:
            isSnapshotRestored && hasRows && variants.openVariantSmartId === null,
        newVariant,
        open: (record: ComplectVariantRecordDto) => guard.run(() => openConfirm.run(record, () => void open(record))),
        openDialog: openConfirm.dialog,
        periodDialog: guard.dialog,
        continueCurrent: toDocument,
    };
};
