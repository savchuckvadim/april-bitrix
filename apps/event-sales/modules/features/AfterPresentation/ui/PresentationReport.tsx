'use client';

import { FC } from 'react';
import { isConcurentsItem } from '../lib/check-presentation.items';
import { usePresentationReport } from '../lib/hooks/use-presentation-report';
import { PresentationReportItem } from './components/PresentationReportItem';
import { PresentationReportStatus } from './components/PresentationReportStatus';
import { ReportConcurents } from './components/ReportConcurents';

interface PresentationReportProps {
    /**
     * Только эти пункты — окно предпроверки отправки: там менеджер
     * дозаполняет ровно то, что было пусто при открытии окна, теми же
     * контролами (снимок — `PreflightPresentationReport`).
     */
    onlyIds?: readonly string[];
}

/**
 * Отчёт о презентации (02.12.2026) — НЕ модальное окно: стоит на месте
 * комментария отчёта о событии, когда отмечено «презентация проведена»;
 * комментарий остаётся под ним и становится необязательным.
 *
 * Восемь пунктов клиента в порядке набора бэка и плановая дата покупки,
 * у каждого текстового пункта — одно поле. На широкой колонке пункты
 * встают в две колонки (контейнерный запрос колонки отчёта), на узкой —
 * в одну. Под пунктом «С какой системой работает» — необязательный блок
 * «Конкуренты» (в окне предпроверки его нет).
 *
 * Сохранять отдельно не нужно: ответы фиксирует и пишет в карточку клиента
 * сама отправка отчёта (submitCheckPresentation).
 */
export const PresentationReport: FC<PresentationReportProps> = ({
    onlyIds,
}) => {
    const view = usePresentationReport(onlyIds);
    const isPreflight = Boolean(onlyIds);

    return (
        <div className="space-y-3">
            <div className="grid gap-x-4 gap-y-3 @2xl:grid-cols-2">
                {view.items.map(item => (
                    <PresentationReportItem
                        key={item.id}
                        item={item}
                        view={view}
                        extra={
                            !isPreflight && isConcurentsItem(item) ? (
                                <ReportConcurents />
                            ) : undefined
                        }
                    />
                ))}
            </div>
            {!isPreflight && (
                <PresentationReportStatus
                    hasMissing={view.missingIds.length > 0}
                    isSaving={view.isSaving}
                    persistError={view.persistError}
                />
            )}
        </div>
    );
};
