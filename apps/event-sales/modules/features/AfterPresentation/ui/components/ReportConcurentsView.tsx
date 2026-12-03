'use client';

import { FC } from 'react';
import {
    ConcurentsBlock,
    type PurchaseSignalsView,
} from '@/modules/features/PurchaseSignals';
import { PRESENTATION_REPORT_TEXT } from '../../data/presentation-report.texts';

/**
 * «Конкуренты» под полем пункта «С какой системой работает»: выбор
 * конкурентов и их сроки (оплачено до, договор до) — то же содержимое, что
 * в карточке «Конкуренты» полей клиента, с тем же состоянием.
 *
 * Необязательно: на заполненность пункта и на отправку не влияет (пункт
 * заполнен текстом в поле). Ни вариантов, ни полей сроков на портале нет —
 * блока нет, пункт выглядит как обычный.
 */
export const ReportConcurentsView: FC<{ signals: PurchaseSignalsView }> = ({
    signals,
}) => {
    if (!signals.hasConcurents) return null;
    return (
        <div className="space-y-1 pt-0.5">
            <p className="text-xs font-medium text-muted-foreground">
                {PRESENTATION_REPORT_TEXT.concurentsCaption}
            </p>
            <ConcurentsBlock signals={signals} />
        </div>
    );
};
