'use client';

import { Check, FileSignature } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import type { ContractUnit } from '@/modules/entities/contract-document';
import { ContractConfirmDialog } from '@/modules/features/contract-confirm';
import { BlockedHint } from '@/modules/shared/ui/BlockedHint/BlockedHint';
import { useContractUnit } from '../hooks/use-contract-unit';
import { ContractGenerateStatus } from './ContractGenerateStatus';

export interface ContractUnitGenerateProps {
    unit: ContractUnit;
}

/**
 * «Сформировать» договор одного варианта: ошибка и ссылка на результат под
 * кнопкой. Кнопка вторичная и по ширине содержимого: главная на экране одна,
 * «Сформировать все договоры» в итоге справа. Причина блокировки общая для всех
 * договоров и написана под той кнопкой, здесь она в подсказке при наведении.
 */
export const ContractUnitGenerate = ({ unit }: ContractUnitGenerateProps) => {
    const contract = useContractUnit(unit);

    return (
        <div className="flex w-full flex-col gap-2">
            <BlockedHint reason={contract.blocker} className="self-start">
                <Button
                    variant="outline"
                    className="self-start"
                    onClick={contract.confirm.open}
                    disabled={contract.isDisabled}
                >
                    {contract.isDone ? <Check className="h-4 w-4" /> : <FileSignature className="h-4 w-4" />}
                    {contract.isGenerating ? 'Формирую…' : 'Сформировать'}
                </Button>
            </BlockedHint>
            <ContractConfirmDialog confirm={contract.confirm} />
            <ContractGenerateStatus
                blocker={null}
                error={contract.error}
                isDone={contract.isDone}
                link={contract.link}
                documentName={contract.documentName}
                savedToDisk={contract.savedToDisk}
            />
        </div>
    );
};
