'use client';

import { FC } from 'react';
import { cn } from '@workspace/ui/lib/utils';
import { REPORT_RING_ROOM_CLASS } from '../data/presentation-report.layout';
import { usePresentationReport } from '../lib/hooks/use-presentation-report';
import {
    PresentationReportLayout,
    type ReportMoreSlot,
} from './components/PresentationReportLayout';
import { PresentationReportItem } from './components/PresentationReportItem';
import { PresentationReportStatus } from './components/PresentationReportStatus';

export type { ReportMoreSlot };

interface PresentationReportProps {
    /**
     * Только эти пункты — окно предпроверки отправки: там менеджер
     * дозаполняет ровно то, что было пусто при открытии окна, теми же
     * контролами (снимок — `PreflightPresentationReport`).
     */
    onlyIds?: readonly string[];
    /**
     * Поля вне отчёта, которые встают под «Ещё» рядом с его необязательными
     * пунктами (комментарий события — `CommentSection`).
     */
    more?: ReportMoreSlot;
}

/**
 * Отчёт о презентации (02.12.2026) — НЕ модальное окно: стоит на месте
 * комментария отчёта о событии, когда отмечено «презентация проведена»;
 * комментарий остаётся под ним необязательным, под «Ещё».
 *
 * На странице — компактная раскладка (10.12.2026,
 * `PresentationReportLayout`): два зеркальных блока сверху, обязательные
 * пункты ниже, необязательные под «Ещё». Подписи слева от полей, поля в
 * одну строку и растут по тексту.
 *
 * В окне предпроверки — только переданные пункты, в две колонки на
 * широком разделе, без «Конкурентов» и строки состояния записи.
 *
 * Сохранять отдельно не нужно: ответы фиксирует и пишет в карточку клиента
 * сама отправка отчёта (submitCheckPresentation).
 */
export const PresentationReport: FC<PresentationReportProps> = ({
    onlyIds,
    more,
}) => {
    const view = usePresentationReport(onlyIds);

    if (onlyIds) {
        return (
            // Окно «Осталось заполнить»: вопросы в две колонки, когда
            // раздел достаточно широкий (раздел — `@container`).
            <div
                className={cn(
                    'grid gap-3 @lg:grid-cols-2',
                    REPORT_RING_ROOM_CLASS,
                )}
            >
                {view.items.map(item => (
                    <PresentationReportItem
                        key={item.id}
                        item={item}
                        view={view}
                    />
                ))}
            </div>
        );
    }

    return (
        <div className={cn('space-y-3', REPORT_RING_ROOM_CLASS)}>
            <PresentationReportLayout view={view} more={more} />
            <PresentationReportStatus
                hasMissing={view.missingIds.length > 0}
                isSaving={view.isSaving}
                persistError={view.persistError}
            />
        </div>
    );
};
