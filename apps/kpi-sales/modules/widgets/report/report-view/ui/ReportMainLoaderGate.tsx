'use client';
import type { ReactNode } from 'react';
import { useReportMainLoader } from '../hooks/use-report-main-loader';
import { ReportMainLoader } from './blocks/ReportMainLoader';

/**
 * Тело отчёта или главный лоадер вместо него, когда расчёт затянулся, а
 * цифр главного источника нет (useReportMainLoader).
 */
export const ReportMainLoaderGate = ({
    children,
}: {
    children: ReactNode;
}) => {
    const { isShown, isLongWait, waitId, countdownSec } =
        useReportMainLoader();
    if (!isShown) return <>{children}</>;
    return (
        <ReportMainLoader
            key={waitId}
            countdownSec={countdownSec}
            isLongWait={isLongWait}
        />
    );
};
