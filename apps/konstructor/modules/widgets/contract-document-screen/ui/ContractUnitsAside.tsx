'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import type { ContractSummaryParts } from '@/modules/features/contract-form';
import { ContractSummaryActions } from './ContractSummaryActions';

export interface ContractUnitsAsideProps {
    /** Сколько вариантов комплекта идёт в договор */
    unitsCount: number;
    /** Варианты собираются одним договором */
    isCommon: boolean;
    parts: ContractSummaryParts;
}

const COMMON_NOTE =
    'Один договор на все варианты: у каждого своя спецификация, стоимость складывается. Номер, даты, ' +
    'реквизиты клиента и поставщик общие.';

const SEPARATE_NOTE =
    'У каждого варианта свой договор: номер, спецификация и формирование. Поля сделки, реквизиты клиента и ' +
    'поставщик общие для всех договоров.';

/**
 * Правая колонка, когда варианты продаются вместе: сводки сборки здесь нет, у
 * каждого варианта своя шапка в карточке. Внизу варианты, поставщик и кнопка:
 * «Сформировать договор» с номером у общего договора, «Сформировать все
 * договоры» у отдельных, их номера лежат в карточках.
 */
export const ContractUnitsAside = ({ unitsCount, isCommon, parts }: ContractUnitsAsideProps) => (
    <SectionCard
        title={isCommon ? 'Договор' : 'Договоры'}
        tone="complect"
        accent
        footer={<ContractSummaryActions parts={parts} />}
    >
        <p className="text-sm">Вариантов комплекта: {unitsCount}</p>
        <p className="text-xs text-muted-foreground">{isCommon ? COMMON_NOTE : SEPARATE_NOTE}</p>
    </SectionCard>
);
