'use client';
import { SnapshotNote, useSnapshotNote } from '@/modules/feature/report-snapshot';
import { ReportProvisionalNote } from './ReportProvisionalNote';

/**
 * Подпись рядом с периодом, пока цифры не окончательные: «Цифры на … —
 * обновляем…» (события или звонки показаны из браузера) или «Данные на
 * ЧЧ:ММ — обновляем…» (предварительные цифры событий, отчёт по частям).
 * Одновременно — только одна: пока виден снимок (у звонков он может
 * остаться, когда события уже пришли предварительными), говорит он — его
 * цифры старше. Видна всем, и на странице сотрудника: её заглавный
 * показатель, планы и конверсии считаются из тех же командных событий и
 * звонков.
 */
export const ReportSnapshotNote = () => {
    const hasSnapshotNote = useSnapshotNote('report') !== null;
    return (
        <span className="ml-2 inline-flex">
            {hasSnapshotNote ? (
                <SnapshotNote scope="report" />
            ) : (
                <ReportProvisionalNote />
            )}
        </span>
    );
};
