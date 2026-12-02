'use client';

import { FC } from 'react';
import type { PresentationReportView } from '../../lib/hooks/use-presentation-report';
import {
    CheckPresentationFieldType,
    type CheckPresentationItem,
} from '../../type/check-presentation-type';
import { CheckPresentationField } from './CheckPresentationField';
import { DesireField } from './DesireField';

interface PresentationReportItemProps {
    item: CheckPresentationItem;
    view: PresentationReportView;
}

/** Один пункт отчёта: «Желание» — свой виджет, остальное — по типу поля. */
export const PresentationReportItem: FC<PresentationReportItemProps> = ({
    item,
    view,
}) =>
    item.type === CheckPresentationFieldType.DESIRE ? (
        <DesireField
            item={item}
            draft={view.desireOf(item.id)}
            isMissing={view.missingIds.includes(item.id)}
            onChoice={value => view.setDesireChoice(item.id, value)}
            onReason={reason => view.setDesireReason(item.id, reason)}
        />
    ) : (
        <CheckPresentationField
            item={item}
            value={view.answers[item.id]}
            isMissing={view.missingIds.includes(item.id)}
            onChange={value => view.setAnswer(item.id, value)}
            blocks={view.blocks}
            onBlockText={view.setBlockText}
            onBlockSub={view.setBlockSub}
            onBlockExpanded={view.setBlockExpanded}
        />
    );
