'use client';

import { FC } from 'react';
import { usePresentationReport } from '../lib/hooks/use-presentation-report';
import { PresentationReportItem } from './components/PresentationReportItem';
import { PresentationReportStatus } from './components/PresentationReportStatus';

interface PresentationReportProps {
    /**
     * Только обязательные пункты — окно предпроверки отправки: там менеджер
     * дозаполняет ровно то, чего не хватает, теми же контролами.
     */
    onlyRequired?: boolean;
}

/**
 * Отчёт о презентации (02.12.2026) — НЕ модальное окно: стоит на месте
 * комментария отчёта о событии, когда отмечено «презентация проведена»;
 * комментарий остаётся под ним и становится необязательным.
 *
 * Восемь пунктов клиента в порядке набора бэка и плановая дата покупки.
 * На широкой колонке пункты встают в две колонки (контейнерный запрос
 * колонки отчёта), на узкой — в одну.
 *
 * Сохранять отдельно не нужно: ответы фиксирует и пишет в карточку клиента
 * сама отправка отчёта (submitCheckPresentation).
 */
export const PresentationReport: FC<PresentationReportProps> = ({
    onlyRequired = false,
}) => {
    const view = usePresentationReport(onlyRequired);

    return (
        <div className="space-y-3">
            <div className="grid gap-x-4 gap-y-3 @2xl:grid-cols-2">
                {view.items.map(item => (
                    <PresentationReportItem
                        key={item.id}
                        item={item}
                        view={view}
                    />
                ))}
            </div>
            {!onlyRequired && (
                <PresentationReportStatus
                    hasMissing={view.missingIds.length > 0}
                    isSaving={view.isSaving}
                    persistError={view.persistError}
                />
            )}
        </div>
    );
};
