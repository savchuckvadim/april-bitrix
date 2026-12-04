'use client';

import { FC } from 'react';
import { splitReportColumns } from '../../lib/check-presentation.columns';
import { isConcurentsItem } from '../../lib/check-presentation.items';
import type { PresentationReportView } from '../../lib/hooks/use-presentation-report';
import { PresentationReportItem } from './PresentationReportItem';
import { ReportConcurents } from './ReportConcurents';

interface PresentationReportColumnsProps {
    view: PresentationReportView;
}

/**
 * Пункты отчёта на странице. На широкой колонке отчёта (`@2xl`) — две
 * независимые колонки, каждая своим столбиком, без выравнивания по рядам;
 * на узкой — одна, в порядке шаблона, плановая дата — после «Должности
 * собеседника». Раскладку считает `splitReportColumns`.
 *
 * Контролы на странице ОДНИ на обе раскладки — форма не рисуется дважды
 * (второй набор полей монтировался бы впустую и путал фокус и id). На узкой
 * колонке обёртки колонок растворяются (`display: contents`), и пункты обеих
 * становятся ячейками одной сетки — порядок им задаёт CSS `order` (место на
 * узкой раскладке). На широкой обёртки — две ячейки сетки, у каждой свой
 * столбик пунктов; `order` там порядок не меняет: внутри колонки он растёт
 * в том же порядке, что и пункты.
 *
 * Под пунктом «С какой системой работает» — блок «Конкуренты».
 */
export const PresentationReportColumns: FC<PresentationReportColumnsProps> = ({
    view,
}) => (
    <div className="grid gap-x-4 gap-y-3 @2xl:grid-cols-2">
        {splitReportColumns(view.items).map(column => (
            <div
                key={column.id}
                data-report-column={column.id}
                className="contents @2xl:flex @2xl:min-w-0 @2xl:flex-col @2xl:gap-3"
            >
                {column.entries.map(({ item, narrowOrder }) => (
                    <div key={item.id} style={{ order: narrowOrder }}>
                        <PresentationReportItem
                            item={item}
                            view={view}
                            extra={
                                isConcurentsItem(item) ? (
                                    <ReportConcurents />
                                ) : undefined
                            }
                        />
                    </div>
                ))}
            </div>
        ))}
    </div>
);
