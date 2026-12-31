'use client';

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectMainRow } from '@/modules/entities/row-set';
import { selectIsCurrentPeriod } from '@/modules/entities/service-offer';
import {
    initSupplyReport,
    selectSupplyCompanyFields,
    selectSupplyReportDealFields,
} from '@/modules/entities/supply-report-document';
import { ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '@/modules/shared/lib/routing';

/**
 * Экран отчёта о поставке: на входе — поля сделки, спецификация, форма, контакты,
 * заявка RPA. Тип клиента или сборка сменились на открытом экране (новая
 * `formRevision`) — спецификация читается заново, как на экране договора.
 * В текущем периоде отдела сервиса отчёт не делают: сюда попадают прямой ссылкой
 * или «Назад» браузера, и экран отправляет к документам.
 */
export const useSupplyReportScreen = () => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    const hasMainRow = Boolean(useAppSelector(selectMainRow));
    const catalogReady = useAppSelector(state => state.catalog.loading === 'succeeded');
    const portalReady = useAppSelector(state => Boolean(state.portal.current));
    const formRevision = useAppSelector(state => state.contractDocument.formRevision);

    const isCurrentPeriod = useAppSelector(selectIsCurrentPeriod);
    // какие поля показать и какие обязательны, решает портал
    const dealFields = useAppSelector(selectSupplyReportDealFields);
    const hasCompanyFields = useAppSelector(state => selectSupplyCompanyFields(state).length > 0);

    useEffect(() => {
        if (hasMainRow && catalogReady && portalReady && !isCurrentPeriod) void dispatch(initSupplyReport());
    }, [hasMainRow, catalogReady, portalReady, isCurrentPeriod, formRevision, dispatch]);

    return {
        hasMainRow,
        isCurrentPeriod,
        dealFields,
        hasCompanyFields,
        toDocuments: () => nav.to(ROUTE_KONSTRUCTOR.DOCUMENT),
        toCreate: () => nav.to(ROUTE_KONSTRUCTOR.START),
    };
};
