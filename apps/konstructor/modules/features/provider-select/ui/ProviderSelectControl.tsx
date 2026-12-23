'use client';

import { Select, SelectTrigger, SelectValue } from '@workspace/ui/components/select';
import { cn } from '@workspace/ui/lib/utils';
// прямыми путями, мимо барреля shared: выбор поставщика стоит и в шапке оболочки
import { TruncatedSelectContent } from '@/modules/shared/ui/TruncatedSelect/TruncatedSelectContent';
import { TruncatedSelectItem } from '@/modules/shared/ui/TruncatedSelect/TruncatedSelectItem';
import type { ProviderChoiceModel } from '../hooks/use-provider-choice';

export interface ProviderSelectControlProps {
    choice: ProviderChoiceModel;
    /** Ширина и вид поля */
    className?: string;
}

/**
 * Селект поставщика документов. Длинное название обрезается многоточием и в
 * поле, и в списке; полное — в подсказке при наведении.
 */
export const ProviderSelectControl = ({ choice, className }: ProviderSelectControlProps) => (
    <Select value={choice.currentId ?? undefined} onValueChange={choice.set}>
        <SelectTrigger
            size="sm"
            aria-label="Поставщик документов"
            title={choice.currentName ?? undefined}
            className={cn('min-w-0', className)}
        >
            <SelectValue className="min-w-0" placeholder="Выберите поставщика" />
        </SelectTrigger>
        <TruncatedSelectContent>
            {choice.options.map(option => (
                <TruncatedSelectItem key={option.value} value={option.value} label={option.label} />
            ))}
        </TruncatedSelectContent>
    </Select>
);
