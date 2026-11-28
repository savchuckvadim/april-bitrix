'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import type { ContractSummaryParts } from '@/modules/features/contract-form';
import { ContractSummaryActions } from './ContractSummaryActions';

export interface ContractUnitsAsideProps {
    /** Сколько договоров формируется: по одному на вариант комплекта */
    unitsCount: number;
    parts: ContractSummaryParts;
}

/**
 * Правая колонка договоров по вариантам: сводки сборки здесь нет, у каждого
 * договора своя шапка в карточке. Поля сделки, реквизиты и поставщик общие;
 * внизу варианты, поставщик и «Сформировать все договоры», номера лежат в
 * карточках договоров.
 */
export const ContractUnitsAside = ({ unitsCount, parts }: ContractUnitsAsideProps) => (
    <SectionCard title="Договоры" tone="complect" accent footer={<ContractSummaryActions parts={parts} />}>
        <p className="text-sm">Вариантов комплекта: {unitsCount}</p>
        <p className="text-xs text-muted-foreground">
            У каждого варианта свой договор: номер, спецификация и формирование. Поля сделки, реквизиты клиента и
            поставщик общие для всех договоров.
        </p>
    </SectionCard>
);
