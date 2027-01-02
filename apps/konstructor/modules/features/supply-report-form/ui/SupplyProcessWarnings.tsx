'use client';

import { Button } from '@workspace/ui/components/button';

export interface SupplyProcessWarningsProps {
    warnings: readonly string[];
    onDeal: () => void;
}

/** Заявка на поставку создана или обновлена, но дошло до неё не всё: что проверить и выход в сделку. */
export const SupplyProcessWarnings = ({ warnings, onDeal }: SupplyProcessWarningsProps) => (
    <div className="flex flex-col gap-2 rounded-md bg-warning/10 px-3 py-2 text-xs text-warning" role="status">
        <p className="font-medium">Заявка записана, проверьте:</p>
        {warnings.map(warning => (
            <p key={warning}>{warning}</p>
        ))}
        <Button type="button" size="sm" variant="outline" className="self-start" onClick={onDeal}>
            Открыть сделку
        </Button>
    </div>
);
