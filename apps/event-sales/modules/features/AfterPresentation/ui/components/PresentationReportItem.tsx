'use client';

import { FC } from 'react';
import { PBX_SALES_EVENT_FIELD_CODES } from '@workspace/event-sales-flow';
import type { PresentationReportView } from '../../lib/hooks/use-presentation-report';
import { extractPaidInput } from '../../lib/check-presentation.system';
import {
    CheckPresentationFieldType,
    type CheckPresentationItem,
} from '../../type/check-presentation-type';
import { DesireField } from './DesireField';
import { InterlocutorField } from './InterlocutorField';
import { ReportDateField } from './ReportDateField';
import { ReportTextField } from './ReportTextField';

interface PresentationReportItemProps {
    item: CheckPresentationItem;
    view: PresentationReportView;
}

/**
 * Один пункт отчёта по его виду: «Желание» — переключатель с причиной,
 * плановая дата — дата, «Собеседник» — контакт с должностью, остальное —
 * одно текстовое поле.
 *
 * «Сколько платят» (поле «С какой системой работает») показывает только
 * ввод менеджера: собранную строку с конкурентами и сроками форма
 * разбирает обратно (`extractPaidInput`), собирает её заново отправка.
 */
export const PresentationReportItem: FC<PresentationReportItemProps> = ({
    item,
    view,
}) => {
    const isMissing = view.missingIds.includes(item.id);
    if (item.type === CheckPresentationFieldType.DESIRE) {
        return (
            <DesireField
                item={item}
                fieldId={view.fieldId(item.id)}
                draft={view.desireOf(item.id)}
                isMissing={isMissing}
                onChoice={value => view.setDesireChoice(item.id, value)}
                onReason={reason => view.setDesireReason(item.id, reason)}
            />
        );
    }
    if (item.type === CheckPresentationFieldType.DATE) {
        return (
            <ReportDateField
                item={item}
                fieldId={view.fieldId(item.id)}
                value={view.answers[item.id]}
                onChange={value => view.setAnswer(item.id, value)}
            />
        );
    }
    const value = view.answers[item.id] ?? '';
    if (item.code === PBX_SALES_EVENT_FIELD_CODES.op_pres_interlocutor_post) {
        return (
            <InterlocutorField
                item={item}
                fieldId={view.fieldId(item.id)}
                value={value}
                isMissing={isMissing}
                onChange={text => view.setAnswer(item.id, text)}
            />
        );
    }
    return (
        <ReportTextField
            item={item}
            fieldId={view.fieldId(item.id)}
            value={
                item.code === PBX_SALES_EVENT_FIELD_CODES.op_5k_competitor
                    ? extractPaidInput(value)
                    : value
            }
            isMissing={isMissing}
            onChange={text => view.setAnswer(item.id, text)}
        />
    );
};
