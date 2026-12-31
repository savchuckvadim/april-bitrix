'use client';

import { useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import { selectCatalog } from '@/modules/entities/catalog';
import {
    alertToneOf,
    validateAcademy,
    validateLt,
    validateLtOther,
} from '@/modules/entities/composition';
import {
    selectGeneralSet,
    selectMainRow,
    selectRowSetContext,
    setTermMonths,
} from '@/modules/entities/row-set';
import {
    selectIsCurrentPeriod,
    selectIsNextPeriodUnsaved,
    selectIsPeriodSwitching,
    selectIsRunningComplect,
} from '@/modules/entities/service-offer';
import { useClosedDocuments, type FixRoute } from '@/modules/features/build-errors';
// прямым путём: баррель редактора тянет весь его UI
import { selectAlertLevels } from '@/modules/features/composition-editor/model/CompositionViewSlice';
import { saveDealIfChanged } from '@/modules/features/deal-send';
import { useCurrentPeriodGuard } from '@/modules/features/service-period';
import {
    DOCUMENT_KINDS,
    ROUTE_KONSTRUCTOR,
    useKonstructorNavigation,
    type DocumentKind,
} from '@/modules/shared/lib/routing';
import { hubDocuments } from '../lib/hub-documents.util';

/**
 * Хаб сделки и шаг «Документ»: какой документ делать; сводка сборки в
 * саммари справа без кнопок. В текущем периоде отдела сервиса отчёт о поставке
 * закрыт, а остальные документы открываются после вопроса. Элемента следующего
 * периода ещё нет — открытие документа создаёт его в фоне: поля документа
 * сохраняются туда.
 */
export const useDocumentHub = () => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    const mainRow = useAppSelector(selectMainRow);
    const general = useAppSelector(selectGeneralSet);
    const catalog = useAppSelector(selectCatalog);
    const { serviceDepartment, regionCode, compositionReviewed } = useAppSelector(selectRowSetContext);
    const levels = useAppSelector(selectAlertLevels);
    const hasMainRow = Boolean(mainRow);
    const closed = useClosedDocuments();
    const isCurrentPeriod = useAppSelector(selectIsCurrentPeriod);
    const isRunningComplect = useAppSelector(selectIsRunningComplect);
    const isNextPeriodUnsaved = useAppSelector(selectIsNextPeriodUnsaved);
    const isPeriodSwitching = useAppSelector(selectIsPeriodSwitching);
    const guard = useCurrentPeriodGuard('document');

    // несобранный пакет LT и академия не под срок сборку не останавливают, но
    // товара за них нет: сервисы LT в КП идут списком, академии в документах не
    // будет. При строгости «ошибки» о них говорит красный блок в «Сборке» справа
    const compositionWarnings = useMemo(() => {
        const composition = mainRow?.composition;
        const complect = composition ? catalog.complects.byCode[composition.complectCode] : null;
        if (!composition || !complect) return [];
        const ctx = {
            catalog,
            complect,
            regionCode,
            serviceDepartment,
            termMonths: setTermMonths(general, catalog),
        };
        return [
            ...validateLt(composition, ctx),
            ...validateLtOther(composition, ctx),
            ...validateAcademy(composition, ctx),
        ]
            .filter(item => alertToneOf(item, levels) === 'warning')
            .map(item => item.message);
    }, [mainRow, general, catalog, regionCode, serviceDepartment, levels]);

    const openDocument = (kind: DocumentKind) => {
        if (isNextPeriodUnsaved) dispatch(saveDealIfChanged());
        nav.toDocument(kind);
    };

    return {
        hasMainRow,
        /** Открыт действующий комплект: правки в сделку уходят только по кнопке */
        isRunningComplect,
        /** Ошибки состава при «не пропускать»: документы закрыты */
        isClosedByErrors: closed.isClosed,
        fixRoutes: closed.routes,
        openFix: (route: FixRoute) => nav.to(route),
        // быстрый счёт собрал набор с наполнением по умолчанию: менеджеру стоит его проверить;
        // документы закрыты — туда же ведёт плашка об ошибках
        isCompositionDefault: compositionReviewed === false && !closed.isClosed,
        toComplect: () => nav.to(ROUTE_KONSTRUCTOR.COMPLECT),
        compositionWarnings,
        documents: hubDocuments(DOCUMENT_KINDS, { isClosed: closed.isClosed || isPeriodSwitching, isCurrentPeriod }),
        toCreate: () => nav.to(ROUTE_KONSTRUCTOR.START),
        openDocument: (kind: DocumentKind) => guard.run(() => openDocument(kind)),
        periodDialog: guard.dialog,
    };
};
