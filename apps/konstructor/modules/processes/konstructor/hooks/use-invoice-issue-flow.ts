'use client';

import { useEffect, useState } from 'react';
import { useAppSelector } from '@/modules/app';
import { useShellChrome } from '@/modules/app/lib/hooks/use-shell-chrome';
import { selectMainRow } from '@/modules/entities/row-set';
import { selectIsSnapshotSettled } from '@/modules/entities/snapshot';
import { useDealFlowSteps } from '@/modules/features/deal-send';
import { useInvoiceReturn } from '@/modules/shared/lib/routing';
import { decideInvoiceIssueSteps, invoiceIssueFrameProps } from '../lib/invoice-issue-frame.util';

/**
 * Рамка формы счёта (/invoices/new): степпер полного потока, если пришли с шага
 * сборки (в том числе через вкладку «Счета») или у сделки была сборка. Решение
 * принимается один раз, когда слепок разложен (decideInvoiceIssueSteps); до
 * этого степпера нет. Рамка стоит всегда: форма не пересоздаётся.
 */
export const useInvoiceIssueFlow = () => {
    const ret = useInvoiceReturn();
    const chrome = useShellChrome();
    const dealSteps = useDealFlowSteps();
    const isSnapshotSettled = useAppSelector(selectIsSnapshotSettled);
    const hasMainRow = Boolean(useAppSelector(selectMainRow));
    const isExpressActive = useAppSelector(state => state.app.expressInvoice);
    const [decided, setDecided] = useState<boolean | null>(null);
    const decision = decideInvoiceIssueSteps({ ...ret, isSnapshotSettled, hasMainRow, isExpressActive });

    useEffect(() => {
        if (decided === null && decision !== null) setDecided(decision);
    }, [decided, decision]);

    return {
        ...invoiceIssueFrameProps({ decided, stepper: chrome.stepper }),
        lockedSteps: dealSteps.lockedSteps,
        onStep: dealSteps.onStep,
    };
};
