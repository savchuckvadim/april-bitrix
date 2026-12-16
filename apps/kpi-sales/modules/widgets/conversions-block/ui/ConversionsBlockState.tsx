'use client';

import React from 'react';
import { ReportBlockWrapper } from '@/modules/entities/report';
import type { ConversionScope } from '@/modules/feature/report-conversions';
import type { ReportSourceStatus } from '@/modules/feature/report-flow';
import { SourceStatusNote } from '@/modules/shared';
import { CONVERSIONS_BLOCK_TEXT } from '../lib/conversions-block.texts';

interface ConversionsBlockStateProps {
    scope: ConversionScope;
    /** Данные scope не готовы: грузятся или не загрузились. */
    status: Exclude<ReportSourceStatus, 'ready'>;
}

/**
 * Блок «Конверсии», пока считать не из чего: данные scope грузятся
 * (загрузка) или не загрузились (подсказка про «Повторить»). Тот же blockId,
 * что у блока с данными: скрытый пользователем блок остаётся скрытым.
 */
export const ConversionsBlockState: React.FC<ConversionsBlockStateProps> = ({
    scope,
    status,
}) => (
    <ReportBlockWrapper
        blockId={`conversions-widget-${scope}`}
        title={CONVERSIONS_BLOCK_TEXT.title}
    >
        <SourceStatusNote
            status={status}
            pendingText={CONVERSIONS_BLOCK_TEXT.pending}
            failedText={CONVERSIONS_BLOCK_TEXT.failed}
        />
    </ReportBlockWrapper>
);
