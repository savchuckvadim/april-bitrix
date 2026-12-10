'use client';

import { FC, ReactNode, useMemo } from 'react';
import { cn } from '@workspace/ui/lib/utils';
import { REPORT_SLOT } from '../../data/presentation-report.layout';
import {
    buildReportLayout,
    type ReportCell,
} from '../../lib/check-presentation.layout';
import { isAnswerFilled } from '../../lib/check-presentation.validation';
import type { PresentationReportView } from '../../lib/hooks/use-presentation-report';
import { PresentationReportItem } from './PresentationReportItem';
import {
    ReportConcurentDates,
    ReportConcurentsChoice,
} from './ReportConcurents';
import { ReportMoreFields } from './ReportMoreFields';

/** Поля вне отчёта, которые встают под «Ещё» вместе с его необязательными. */
export interface ReportMoreSlot {
    content: ReactNode;
    /** Сколько полей в `content`. */
    count: number;
    /** Сколько из них заполнено. */
    filled: number;
}

interface PresentationReportLayoutProps {
    view: PresentationReportView;
    more?: ReportMoreSlot;
}

/**
 * Место ячейки на УЗКОЙ раскладке (одна колонка): сначала левый блок,
 * потом правый. На широкой — порядок разметки (строки друг напротив
 * друга). Классы — литералами, чтобы их видел Tailwind.
 */
const NARROW_ORDER = [
    'order-1',
    'order-2',
    'order-3',
    'order-4',
    'order-5',
    'order-6',
    'order-7',
    'order-8',
] as const;

/**
 * Компактный отчёт о презентации на странице (10.12.2026):
 *
 * - сверху два зеркальных блока (`REPORT_TOP_ROWS`): слева собеседник,
 *   желание с причиной и плановая дата покупки, справа конкуренты, «сколько
 *   платят» и сроки конкурента — строки друг напротив друга;
 * - ниже обязательные пункты рядами по два, одиночный — во всю ширину;
 * - необязательные пункты (планы по компании) и комментарий — под «Ещё».
 *
 * Контролы ОДНИ на обе раскладки: на узкой колонке ячейки встают одной
 * колонкой по CSS `order`, разметка не дублируется. Пустая ячейка (поля
 * нет на портале) на узкой не даёт лишнего отступа, на широкой держит
 * место — соседний блок не съезжает.
 */
export const PresentationReportLayout: FC<PresentationReportLayoutProps> = ({
    view,
    more,
}) => {
    const layout = useMemo(() => buildReportLayout(view.items), [view.items]);
    const rows = layout.top.length;

    const renderCell = (cell: ReportCell | null): ReactNode => {
        if (!cell) return null;
        if (cell.kind === 'item') {
            return <PresentationReportItem item={cell.item} view={view} />;
        }
        return cell.slot === REPORT_SLOT.concurents ? (
            <ReportConcurentsChoice />
        ) : (
            <ReportConcurentDates />
        );
    };

    const moreTotal = layout.more.length + (more?.count ?? 0);
    const moreFilled =
        layout.more.filter(item => isAnswerFilled(item, view.answers[item.id]))
            .length + (more?.filled ?? 0);

    return (
        <div className="space-y-3">
            <div className="grid gap-x-4 gap-y-2 @2xl:grid-cols-2">
                {layout.top.flatMap((row, index) => [
                    <div
                        key={`left-${index}`}
                        data-report-side="left"
                        className={cn(
                            'min-w-0 empty:hidden @2xl:order-none @2xl:empty:block',
                            NARROW_ORDER[index],
                        )}
                    >
                        {renderCell(row.left)}
                    </div>,
                    <div
                        key={`right-${index}`}
                        data-report-side="right"
                        className={cn(
                            'min-w-0 empty:hidden @2xl:order-none @2xl:empty:block',
                            NARROW_ORDER[rows + index],
                        )}
                    >
                        {renderCell(row.right)}
                    </div>,
                ])}
            </div>

            {layout.main.length > 0 && (
                <div className="grid gap-x-4 gap-y-2 @2xl:grid-cols-2">
                    {layout.main.flatMap(row =>
                        row.map(item => (
                            <div
                                key={item.id}
                                className={cn(
                                    'min-w-0',
                                    row.length === 1 && '@2xl:col-span-2',
                                )}
                            >
                                <PresentationReportItem
                                    item={item}
                                    view={view}
                                />
                            </div>
                        )),
                    )}
                </div>
            )}

            {moreTotal > 0 && (
                <ReportMoreFields total={moreTotal} filled={moreFilled}>
                    {layout.more.map(item => (
                        <PresentationReportItem
                            key={item.id}
                            item={item}
                            view={view}
                        />
                    ))}
                    {more?.content}
                </ReportMoreFields>
            )}
        </div>
    );
};
