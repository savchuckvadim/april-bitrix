'use client';
import { SnapshotNote } from '@/modules/feature/report-snapshot';
import { useIsUserReport } from '../../lib/use-is-user-report';

/**
 * Подпись «Цифры на … — обновляем…» рядом с периодом: события или звонки
 * вкладки показаны из браузера, свежий расчёт идёт. Видна всем, пока цифры
 * не свежие. На странице сотрудника не показывается: там свои данные.
 */
export const ReportSnapshotNote = () => {
    const isUserReport = useIsUserReport();
    if (isUserReport) return null;
    return (
        <span className="ml-2 inline-flex">
            <SnapshotNote scope="report" />
        </span>
    );
};
