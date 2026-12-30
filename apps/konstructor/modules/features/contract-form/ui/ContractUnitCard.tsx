'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { SectionCard } from '@workspace/april-ui/surfaces';
import type { ContractUnit } from '@/modules/entities/contract-document';
import { ContractUnitGenerate } from './ContractUnitGenerate';
import { ContractUnitNumberField } from './ContractUnitNumberField';
import { ContractUnitSpecification } from './ContractUnitSpecification';
import { ContractUnitSummary } from './ContractUnitSummary';

export interface ContractUnitCardProps {
    unit: ContractUnit;
    /** Номер спецификации варианта в общем договоре; null — у варианта свой договор */
    specificationNumber: number | null;
}

/**
 * Карточка варианта комплекта в договоре: название, шапка и свёрнутая
 * спецификация. У отдельного договора варианта в ней же номер и
 * «Сформировать»; в общем договоре они одни на экран и стоят в итоге справа.
 * Открытый вариант помечен и выделен кромкой: его набор строк идёт в договор
 * из живого состояния.
 */
export const ContractUnitCard = ({ unit, specificationNumber }: ContractUnitCardProps) => (
    <SectionCard
        title={unit.title}
        description={specificationNumber === null ? undefined : `Спецификация № ${specificationNumber} общего договора`}
        tone="complect"
        accent={unit.isOpen}
        actions={
            unit.isOpen ? (
                <ToneBadge
                    tone="primary"
                    variant="soft"
                    size="sm"
                    title="Договор собирается по набору строк, который сейчас открыт в конструкторе"
                >
                    Сейчас редактируется
                </ToneBadge>
            ) : null
        }
        footer={specificationNumber === null ? <ContractUnitGenerate unit={unit} /> : undefined}
    >
        <ContractUnitSummary summary={unit.summary} />
        {specificationNumber === null ? <ContractUnitNumberField unit={unit} /> : null}
        <ContractUnitSpecification unit={unit} />
    </SectionCard>
);
