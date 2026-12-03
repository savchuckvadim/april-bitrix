'use client';

import { FC } from 'react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import type { PurchaseSignalsView } from '../lib/hooks/use-purchase-signals';
import { ConcurentsBlock } from './ConcurentsBlock';

/**
 * «Конкуренты» — кто держит клиента и до какого срока.
 *
 * Справочник и сроки живут вместе: клиент освобождается, когда у конкурента
 * кончается оплата или договор. Выбор пишется в CRM сразу, как и даты.
 * Содержимое — общий `ConcurentsBlock` (его же показывает отчёт о
 * презентации у пункта «С какой системой работает»).
 */
export const ConcurentsCard: FC<{ signals: PurchaseSignalsView }> = ({
    signals,
}) => (
    <SectionCard title="Конкуренты" density="compact" collapsible defaultOpen>
        <ConcurentsBlock signals={signals} />
    </SectionCard>
);
