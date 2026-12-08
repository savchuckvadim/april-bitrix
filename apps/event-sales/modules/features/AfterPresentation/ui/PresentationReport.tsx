'use client';

import { FC } from 'react';
import { usePresentationReport } from '../lib/hooks/use-presentation-report';
import { PresentationReportColumns } from './components/PresentationReportColumns';
import { PresentationReportItem } from './components/PresentationReportItem';
import { PresentationReportStatus } from './components/PresentationReportStatus';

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
 * у каждого текстового пункта — одно поле. На странице пункты встают в две
 * независимые колонки на широкой колонке отчёта и в одну на узкой
 * (`PresentationReportColumns`), под пунктом «С какой системой работает» —
 * необязательный блок «Конкуренты».
 *
 * В окне предпроверки — одной колонкой, без «Конкурентов» и без строки
 * состояния записи: колонка окна узкая, и там только пустые пункты.
 *
 * Сохранять отдельно не нужно: ответы фиксирует и пишет в карточку клиента
 * сама отправка отчёта (submitCheckPresentation).
 */
export const PresentationReport: FC<PresentationReportProps> = ({
    onlyIds,
}) => {
    const view = usePresentationReport(onlyIds);

    if (onlyIds) {
        return (
            // Окно «Осталось заполнить»: вопросы в две колонки, когда
            // раздел достаточно широкий (раздел — `@container`).
            <div className="grid gap-3 @lg:grid-cols-2">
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
        <div className="space-y-3">
            <PresentationReportColumns view={view} />
            <PresentationReportStatus
                hasMissing={view.missingIds.length > 0}
                isSaving={view.isSaving}
                persistError={view.persistError}
            />
        </div>
    );
};
