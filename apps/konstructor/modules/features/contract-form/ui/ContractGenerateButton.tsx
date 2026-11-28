'use client';

import { Check, FileSignature } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { useContractGenerate } from '../hooks/use-contract-generate';
import { ContractGenerateStatus } from './ContractGenerateStatus';

/**
 * «Сформировать договор»: стоит в итоге экрана всегда. Невозможное
 * формирование делает кнопку неактивной и пишет причину под ней, ошибка и
 * ссылка на результат идут следом.
 */
export const ContractGenerateButton = () => {
    const generate = useContractGenerate();

    return (
        <div className="flex flex-col gap-2">
            <Button className="w-full" onClick={() => void generate.run()} disabled={generate.button.disabled}>
                {generate.isDone ? <Check className="h-4 w-4" /> : <FileSignature className="h-4 w-4" />}
                {generate.button.label}
            </Button>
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
