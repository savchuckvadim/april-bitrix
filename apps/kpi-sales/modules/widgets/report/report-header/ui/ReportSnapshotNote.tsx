'use client';
import { SnapshotNote } from '@/modules/feature/report-snapshot';

/**
 * Подпись «Цифры на … — обновляем…» рядом с периодом: события или звонки
 * показаны из браузера, свежий расчёт идёт. Видна всем, пока цифры не
 * свежие, — и на странице сотрудника: её заглавный показатель, планы и
 * конверсии считаются из тех же командных событий и звонков.
 */
export const ReportSnapshotNote = () => (
    <span className="ml-2 inline-flex">
        <SnapshotNote scope="report" />
    </span>
);
