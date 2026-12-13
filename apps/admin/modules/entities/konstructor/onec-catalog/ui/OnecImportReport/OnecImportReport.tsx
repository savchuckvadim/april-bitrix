'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { importTotals, totalsBadges } from '../../lib/onec-import-report.util';
import type { OnecImportReport as OnecImportReportData } from '../../model';
import { OnecImportNotes } from './components/OnecImportNotes';
import { OnecImportSectionsTable } from './components/OnecImportSectionsTable';
import { OnecMovedMappingsTable } from './components/OnecMovedMappingsTable';

export interface OnecImportReportProps {
    report: OnecImportReportData;
    /** true — записано, false — это была проверка. */
    applied: boolean;
}

/**
 * Отчёт загрузки: итоги, разбивка по справочникам, переехавшие
 * соответствия, незнакомые ключи и пропущенные записи.
 */
export function OnecImportReport({ report, applied }: OnecImportReportProps) {
    const badges = totalsBadges(importTotals(report), applied);

    return (
        <div className="flex flex-col gap-3 rounded-md border p-3">
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">
                    {applied ? 'Записано:' : 'Проверка, без записи:'}
                </span>
                {badges.map(badge => (
                    <ToneBadge key={badge.key} tone={badge.tone} variant="soft">
                        {badge.label}
                    </ToneBadge>
                ))}
            </div>
            <OnecImportSectionsTable sections={report.sections} />
            {report.movedMappings.length > 0 && (
                <OnecMovedMappingsTable moved={report.movedMappings} applied={applied} />
            )}
            <OnecImportNotes
                unknownCatalogs={report.unknownCatalogs}
                skipped={report.skipped}
            />
        </div>
    );
}
