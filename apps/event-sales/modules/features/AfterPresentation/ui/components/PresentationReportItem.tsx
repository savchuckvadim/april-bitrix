'use client';

import { FC, ReactNode } from 'react';
import type { PresentationReportView } from '../../lib/hooks/use-presentation-report';
import {
    CheckPresentationFieldType,
    type CheckPresentationItem,
} from '../../type/check-presentation-type';
import { DesireField } from './DesireField';
import { ReportDateField } from './ReportDateField';
import { ReportTextField } from './ReportTextField';

interface PresentationReportItemProps {
    item: CheckPresentationItem;
    view: PresentationReportView;
    /** Необязательное дополнение под полем текстового пункта. */
    extra?: ReactNode;
}

/**
 * Один пункт отчёта по его виду: «Желание» — переключатель с причиной,
 * плановая дата — дата, остальное — одно текстовое поле.
 */
export const PresentationReportItem: FC<PresentationReportItemProps> = ({
    item,
    view,
    extra,
}) => {
    if (item.type === CheckPresentationFieldType.DESIRE) {
        return (
            <DesireField
                item={item}
                fieldId={view.fieldId(item.id)}
                draft={view.desireOf(item.id)}
                isMissing={view.missingIds.includes(item.id)}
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
    return (
        <ReportTextField
            item={item}
            fieldId={view.fieldId(item.id)}
            value={view.answers[item.id] ?? ''}
            isMissing={view.missingIds.includes(item.id)}
            onChange={text => view.setAnswer(item.id, text)}
        >
            {extra}
        </ReportTextField>
    );
};
