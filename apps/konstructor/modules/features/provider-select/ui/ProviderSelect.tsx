'use client';

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@workspace/ui/components/select';
import { useProviderChoice } from '../hooks/use-provider-choice';

/**
 * Поставщик документов компактным селектом в одну строку над сводкой, как
 * «Кол-во ОД» на шаге «Комплект»; поставщик один — ничего не рисуем.
 */
export const ProviderSelect = () => {
    const provider = useProviderChoice();

    if (!provider.canChoose) return null;

    return (
        <div className="flex items-center gap-3">
            <span className="shrink-0 text-sm text-muted-foreground">Поставщик</span>
            <Select value={provider.currentId ?? undefined} onValueChange={provider.set}>
                <SelectTrigger size="sm" className="w-full min-w-0" aria-label="Поставщик документов">
                    <SelectValue placeholder="Выберите поставщика" />
                </SelectTrigger>
                <SelectContent>
                    {provider.options.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
};
