'use client';

import { FC } from 'react';
import { usePurchaseSignals } from '@/modules/features/PurchaseSignals';
import { ReportConcurentsView } from './ReportConcurentsView';

/** «Конкуренты» у пункта «С какой системой работает» — общий хук полей клиента. */
export const ReportConcurents: FC = () => {
    const signals = usePurchaseSignals();
    return <ReportConcurentsView signals={signals} />;
};
