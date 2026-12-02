'use client';

import { FC } from 'react';
import { EMPTY_SURVEY_BLOCK } from '../../lib/check-presentation.blocks';
import type { PresentationReportView } from '../../lib/hooks/use-presentation-report';
import {
    CheckPresentationFieldType,
    type CheckPresentationItem,
} from '../../type/check-presentation-type';
import { DesireField } from './DesireField';
import { ReportDateField } from './ReportDateField';
import { SurveyBlockField } from './SurveyBlockField';

interface PresentationReportItemProps {
    item: CheckPresentationItem;
    view: PresentationReportView;
}

/**
 * Один пункт отчёта по его виду: «Желание» — переключатель с причиной,
 * плановая дата — дата, остальное — пункт с подвопросами.
 */
export const PresentationReportItem: FC<PresentationReportItemProps> = ({
    item,
    view,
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
        <SurveyBlockField
            item={item}
            block={view.blocks[item.id] ?? EMPTY_SURVEY_BLOCK}
            isMissing={view.missingIds.includes(item.id)}
            onText={text => view.setBlockText(item.id, text)}
            onSub={(index, text) => view.setBlockSub(item.id, index, text)}
            onExpanded={expanded => view.setBlockExpanded(item.id, expanded)}
        />
    );
};
