'use client';

import { Check, FileSignature } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { ContractConfirmDialog } from '@/modules/features/contract-confirm';
import { BlockedHint } from '@/modules/shared/ui/BlockedHint/BlockedHint';
import { useContractGenerate } from '../hooks/use-contract-generate';
import type { OneContractScope } from '../lib/contract-summary.util';
import { ContractGenerateStatus } from './ContractGenerateStatus';

export interface ContractGenerateButtonProps {
    /** Договор по открытой сборке или общий договор на все варианты */
    scope: OneContractScope;
}

/**
 * «Сформировать договор»: стоит в итоге экрана всегда и открывает окно
 * подтверждения. Невозможное формирование делает кнопку неактивной: причина в
 * подсказке кнопки и плашкой под ней, ошибка и ссылка на результат идут следом.
 */
export const ContractGenerateButton = ({ scope }: ContractGenerateButtonProps) => {
    const generate = useContractGenerate(scope);

    return (
        <div className="flex flex-col gap-2">
            <BlockedHint reason={generate.button.reason}>
                <Button className="w-full" onClick={generate.confirm.open} disabled={generate.button.disabled}>
                    {generate.isDone ? <Check className="h-4 w-4" /> : <FileSignature className="h-4 w-4" />}
                    {generate.button.label}
                </Button>
            </BlockedHint>
            <ContractConfirmDialog confirm={generate.confirm} />
            {generate.warning ? <p className="text-xs text-warning">{generate.warning}</p> : null}
            <ContractGenerateStatus
                blocker={generate.button.reason}
                error={generate.error}
                isDone={generate.isDone}
                link={generate.link}
                documentName={generate.documentName}
                savedToDisk={generate.savedToDisk}
            />
        </div>
    );
};
