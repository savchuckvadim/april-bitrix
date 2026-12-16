'use client';

import React from 'react';
import { ReportBlockWrapper } from '@/modules/entities/report';
import type { ConversionScope } from '@/modules/feature/report-conversions';
import type { ReportSourceStatus } from '@/modules/feature/report-flow';
import { Preloader } from '@/modules/shared';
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
        {status === 'pending' ? (
            <div className="flex flex-col items-center gap-3 py-10 text-muted-foreground">
                <Preloader />
                <p className="text-sm">{CONVERSIONS_BLOCK_TEXT.pending}</p>
            </div>
        ) : (
            <p className="py-4 text-sm text-muted-foreground">
                {CONVERSIONS_BLOCK_TEXT.failed}
            </p>
        )}
    </ReportBlockWrapper>
);
