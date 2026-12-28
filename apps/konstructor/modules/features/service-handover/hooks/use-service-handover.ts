'use client';

import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { openDealPage } from '@/modules/app/model/document-run.thunk';
import type { HandoverResult } from '@/modules/entities/service-handover';
import { selectHandoverReportFile } from '@/modules/entities/supply-report-document';
import { openServiceDeal } from '../lib/open-service-deal';

/**
 * Передача в отдел сервиса после отчёта о поставке: открыто ли окно и чем
 * закончилась передача. Окно закрыли без передачи — кнопка остаётся, отчёт
 * заново делать не нужно.
 */
export const useServiceHandover = () => {
    const dispatch = useAppDispatch();
    const domain = useAppSelector(state => state.app.domain);
    const reportFile = useAppSelector(selectHandoverReportFile);
    const [isOpen, setOpen] = useState(false);
    const [result, setResult] = useState<HandoverResult | null>(null);

    return {
        reportFile,
        isOpen,
        result,
        open: () => {
            setResult(null);
            setOpen(true);
        },
        close: () => setOpen(false),
        onDone: setResult,
        openServiceDeal: (dealId: number) => void openServiceDeal(domain, dealId),
        /** Передача закончена: в Битриксе возвращаемся в сделку, вне его закрываем окно */
        finish: () => {
            if (!dispatch(openDealPage())) setOpen(false);
        },
    };
};

export type ServiceHandover = ReturnType<typeof useServiceHandover>;
