'use client';

import { ComplectModeSelect } from '@/modules/features/complect-mode-select';
import {
    ContractGenerateAllButton,
    ContractGenerateButton,
    ContractNumberField,
    type ContractSummaryParts,
} from '@/modules/features/contract-form';
import { ProviderChoice } from '@/modules/features/provider-select';

export interface ContractSummaryActionsProps {
    parts: ContractSummaryParts;
}

/**
 * Низ итога на экране «Договор»: варианты в договоре, поставщик, номер (когда
 * договор один) и кнопка формирования. Кнопка стоит при любом составе итога.
 */
export const ContractSummaryActions = ({ parts }: ContractSummaryActionsProps) => (
    <div className="flex w-full flex-col gap-3">
        <ComplectModeSelect />
        <ProviderChoice />
        {parts.showContractNumber ? <ContractNumberField /> : null}
        {parts.generate === 'all' ? (
            <ContractGenerateAllButton />
        ) : (
            <ContractGenerateButton key={parts.generate} scope={parts.generate} />
        )}
    </div>
);
