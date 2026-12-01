'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import { BuildSummary } from '@/modules/features/build-summary';
import type { ContractSummaryParts } from '@/modules/features/contract-form';
import { ContractSummaryActions } from './ContractSummaryActions';

export interface ContractSingleAsideProps {
    parts: ContractSummaryParts;
}

/**
 * Правая колонка одного договора: сводка сборки; внизу варианты, поставщик,
 * номер договора и «Сформировать договор».
 */
export const ContractSingleAside = ({ parts }: ContractSingleAsideProps) => (
    <SectionCard title="Сборка" tone="complect" accent footer={<ContractSummaryActions parts={parts} />}>
        <BuildSummary collapsible />
    </SectionCard>
);
