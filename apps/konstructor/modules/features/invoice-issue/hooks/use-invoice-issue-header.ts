'use client';

import { useEffect, useState } from 'react';
import { useAppSelector } from '@/modules/app';
import { selectMainRow } from '@/modules/entities/row-set';
import {
    fullBuildRoute,
    invoiceIssueBack,
    issuedReturnPoint,
    ROUTE_KONSTRUCTOR,
    useFlowFrameState,
    useKonstructorNavigation,
} from '@/modules/shared/lib/routing';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';

/**
 * Заголовок формы: «Назад» туда, откуда пришли (недоступна, пока счёт
 * выставляется), «К полной сборке» на шаге экспресс-счёта и нужен ли выбор региона.
 */
export const useInvoiceIssueHeader = () => {
    const nav = useKonstructorNavigation();
    const issue = useInvoiceIssueContext();
    const regionCode = useAppSelector(state => state.rowSet.context.regionCode);
    const hasMainRow = Boolean(useAppSelector(selectMainRow));

    // со строкой шагов «Назад» стоит в ней; у быстрого счёта без шагов — в заголовке
    const hasOwnBack = !(useFlowFrameState()?.hasNav ?? false);

    // у сборки регион уже выбран на шаге «Параметры» (у экспресс-счёта — на его первом шаге);
    // счёт без сборки начинается с него
    const hasNoRegion = issue.isReady && ((!issue.hadBuild && !issue.isExpressBuild) || !regionCode);
    // выдача упала после записи сборки: поле остаётся, иначе регион в форме уже не поправить
    const [isRegionShown, setIsRegionShown] = useState(false);
    useEffect(() => {
        if (hasNoRegion) setIsRegionShown(true);
    }, [hasNoRegion]);

    const back = invoiceIssueBack({ ...issue.ret, hasMainRow, isExpressStep: issue.isExpressStep });

    return {
        hasOwnBack,
        needsRegion: hasNoRegion || isRegionShown,
        isBackDisabled: issue.isSubmitting,
        backLabel: back.label,
        back: () => nav.to(back.route, back.from),
        // во вкладку «Счета» с исходным шагом потока: её «К сборке» вернёт туда же
        toInvoices: () => nav.to(ROUTE_KONSTRUCTOR.INVOICES, issuedReturnPoint(issue.ret)),
        hasFullBuild: issue.isExpressStep,
        // уход с формы как любой другой: пока экспресс не закончен (план first), строки остаются в
        // сборке; после выданного счёта (форма «Выставить ещё») невыданные правки откатываются с тостом
        toFullBuild: () => nav.to(fullBuildRoute({ from: ROUTE_KONSTRUCTOR.EXPRESS_INVOICE, hasMainRow })),
    };
};
