'use client';

import { FileSignature } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { useContractUnits } from '../hooks/use-contract-units';

/**
 * «Сформировать все договоры» в итоге экрана, когда варианты продаются вместе:
 * пояснение режима «Все варианты одним договором», кнопка, причина её
 * неактивности и счётчик готовых. Кнопка стоит всегда, как «Сформировать
 * договор» у одного договора.
 */
export const ContractGenerateAllButton = () => {
    const contracts = useContractUnits();

    return (
        <div className="flex flex-col gap-2">
            {contracts.isSingleContract ? (
                <p className="text-xs text-muted-foreground">{contracts.singleContractNote}</p>
            ) : null}
            <Button className="w-full" onClick={contracts.generateAll} disabled={contracts.button.disabled}>
                <FileSignature className="h-4 w-4" />
                {contracts.button.label}
            </Button>
            {contracts.button.reason ? (
                <p className="text-xs text-muted-foreground">{contracts.button.reason}</p>
            ) : null}
            {contracts.doneCount ? (
                <p className="text-xs text-muted-foreground">
                    Сформировано договоров: {contracts.doneCount} из {contracts.units.length}
                </p>
            ) : null}
        </div>
    );
};
