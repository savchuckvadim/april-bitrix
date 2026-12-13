'use client';

import { DATA_IMPORT_TEXT, type DataImportPreview } from '@/modules/entities/data-import';
import { StatGrid, type StatItem } from '../common/StatGrid';

const T = DATA_IMPORT_TEXT.preview;

/** Главные числа файла и реквизиты (Организация / ИП, без адреса). */
export const PreviewTotals = ({ preview }: { preview: DataImportPreview }) => {
    const { totals, requisites } = preview;
    const items: StatItem[] = [
        { label: T.rows, value: totals.rows },
        { label: T.companies, value: totals.companies },
        { label: T.contacts, value: totals.contacts },
        {
            label: `${T.requisites}: ${T.organization}`,
            value: requisites.organization,
        },
        { label: `${T.requisites}: ${T.ip}`, value: requisites.ip },
        { label: T.requisitesWithoutAddress, value: requisites.withoutAddress, tone: 'muted' },
    ];
    const problems: StatItem[] = [
        { label: T.withoutInn, value: requisites.withoutInn, tone: 'muted' },
        { label: T.skippedRows, value: totals.skippedRows, tone: totals.skippedRows ? 'warning' : 'muted' },
        { label: T.rowsWithErrors, value: totals.rowsWithErrors, tone: totals.rowsWithErrors ? 'destructive' : 'muted' },
        { label: T.rowsWithWarnings, value: totals.rowsWithWarnings, tone: totals.rowsWithWarnings ? 'warning' : 'muted' },
    ];
    return (
        <div className="space-y-2">
            <StatGrid items={items} />
            <StatGrid items={problems} />
        </div>
    );
};
