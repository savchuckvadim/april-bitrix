'use client';

import { FC } from 'react';
import { useThemeTraits } from '@workspace/theme';
import { usePurchaseSignals } from '@/modules/features/PurchaseSignals';
import {
    ReportConcurentDatesView,
    ReportConcurentsChoiceView,
} from './ReportConcurentsView';

/** «Конкуренты» отчёта — общий хук полей клиента и вид по черте темы. */
export const ReportConcurentsChoice: FC = () => {
    const signals = usePurchaseSignals();
    const { checklistChoiceView } = useThemeTraits();
    return (
        <ReportConcurentsChoiceView
            signals={signals}
            view={checklistChoiceView}
        />
    );
};

/** Сроки конкурента отчёта — общий хук полей клиента. */
export const ReportConcurentDates: FC = () => (
    <ReportConcurentDatesView signals={usePurchaseSignals()} />
);
