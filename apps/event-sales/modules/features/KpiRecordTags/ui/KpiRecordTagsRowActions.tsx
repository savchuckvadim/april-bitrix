'use client';

import { FC, useState } from 'react';
import { Tags } from 'lucide-react';
import { IconAction } from '@workspace/april-ui';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import type { EVHistoryRecord } from '@/modules/entities/EVHistory/model/history-record.type';
import { selectEventTagCatalog } from '@/modules/features/EventTags/lib/event-tags-selectors';
import { eventTagTitlesOf } from '@/modules/features/EventTags/lib/event-tags-catalog';
import { canEditRecordTags } from '../lib/kpi-record-tags-edit';
import { KPI_TAGS_TEXT as TEXT } from '../lib/kpi-record-tags-texts';
import { KpiRecordTagsDialog } from './KpiRecordTagsDialog';

interface KpiRecordTagsRowActionsProps {
    record: EVHistoryRecord;
}

/**
 * Признаки строки «Истории» и кнопка «Изменить признаки»: названия
 * признаков записи (коды не показываем) и правка уже отправленного отчёта.
 * Кнопка — только у состоявшихся событий и если портал завёл признаки.
 */
export const KpiRecordTagsRowActions: FC<KpiRecordTagsRowActionsProps> = ({
    record,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const catalog = useAppSelector(selectEventTagCatalog);
    const titles = eventTagTitlesOf(catalog, record.tags);
    const canEdit = canEditRecordTags(record, catalog.length);

    if (!titles.length && !canEdit) return null;

    return (
        <span className="inline-flex min-w-0 items-center gap-1">
            {titles.length > 0 && (
                <span
                    title={titles.join(', ')}
                    className="min-w-0 truncate text-xs text-muted-foreground"
                >
                    {titles.join(', ')}
                </span>
            )}
            {canEdit && (
                <>
                    <IconAction
                        icon={Tags}
                        label={TEXT.button}
                        size="sm"
                        variant="ghost"
                        onClick={() => setIsOpen(true)}
                    />
                    {isOpen && (
                        <KpiRecordTagsDialog
                            historyElementId={record.id}
                            open={isOpen}
                            onClose={() => setIsOpen(false)}
                        />
                    )}
                </>
            )}
        </span>
    );
};
