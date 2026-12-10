'use client';

import { FC } from 'react';
import type { ChecklistChoiceView } from '@workspace/theme';
import { Spinner } from '@workspace/april-ui';
import {
    PurchaseDateInput,
    type PurchaseSignalsView,
} from '@/modules/features/PurchaseSignals';
import { ChoiceChips } from '@/modules/shared/ui/ChoiceChips';
import { ChoiceSelect } from '@/modules/shared/ui/ChoiceSelect';
import { PRESENTATION_REPORT_TEXT } from '../../data/presentation-report.texts';
import { ReportFieldRow } from './ReportFieldRow';

/**
 * «Конкуренты» в правом верхнем блоке отчёта — кто держит клиента. Тот же
 * выбор и то же состояние, что в карточке «Конкуренты» полей клиента
 * (`usePurchaseSignals`), пишется в CRM сразу. Вид — по черте темы: в
 * классических схемах чипы, в новых — выпадающий множественный выбор.
 *
 * Необязательно; вариантов на портале нет — строки нет.
 */
export const ReportConcurentsChoiceView: FC<{
    signals: PurchaseSignalsView;
    view: ChecklistChoiceView;
}> = ({ signals, view }) => {
    const { options, selected, isSaving, toggle } = signals.concurents;
    if (!options.length) return null;
    const control = {
        ariaLabel: PRESENTATION_REPORT_TEXT.concurentsLabel,
        options,
        selected,
        disabled: isSaving,
        onToggle: toggle,
    };

    return (
        <ReportFieldRow label={PRESENTATION_REPORT_TEXT.concurentsLabel}>
            <div className="flex min-h-9 min-w-0 flex-wrap items-center gap-2">
                {view === 'select' ? (
                    <ChoiceSelect
                        {...control}
                        placeholder={
                            PRESENTATION_REPORT_TEXT.concurentsPlaceholder
                        }
                    />
                ) : (
                    <ChoiceChips {...control} />
                )}
                {/* Выбор пишется в карточки клиента — без отклика менеджер
                    жал бы снова и снова. */}
                {isSaving && <Spinner size="sm" label="Сохраняем" />}
            </div>
        </ReportFieldRow>
    );
};

/**
 * Сроки конкурента — «Оплачено до» и «Договор до» в одну строку, напротив
 * плановой даты покупки. Полей сроков на портале нет — строки нет.
 */
export const ReportConcurentDatesView: FC<{ signals: PurchaseSignalsView }> = ({
    signals,
}) => {
    if (!signals.concurentDates.length) return null;
    return (
        <div className="flex min-h-9 min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {signals.concurentDates.map(date => (
                <PurchaseDateInput key={date.code} date={date} inline />
            ))}
        </div>
    );
};
