'use client';

import { MicroSkeleton } from '@workspace/april-ui/feedback';
import { Select, SelectTrigger, SelectValue } from '@workspace/ui/components/select';
import { cn } from '@workspace/ui/lib/utils';
// прямыми путями, мимо барреля shared: чип живёт в шапке оболочки
import { TruncatedSelectContent } from '@/modules/shared/ui/TruncatedSelect/TruncatedSelectContent';
import { TruncatedSelectItem } from '@/modules/shared/ui/TruncatedSelect/TruncatedSelectItem';
import { useProviderChoice } from '../hooks/use-provider-choice';
import { ProviderChipLabel } from './ProviderChipLabel';

export interface ProviderChipProps {
    /** Тонкая шапка вкладки карточки: чип уже, без подписи, полное название в подсказке */
    slim?: boolean;
}

/**
 * Поставщик документов в шапке: на кого делаются КП, счета и договоры. По
 * нажатию — выбор из списка портала (тот же выбор, что на экранах). Ширина
 * фиксированная, как у ChipSelect: смена поставщика шапку не сдвигает, высота
 * та же, что у соседних чипов. Длинное название обрезается многоточием, полное
 * — в подсказке. Пока список в пути — скелетон того же размера; поставщиков у
 * портала нет — чипа нет; поставщик один — чип без выбора.
 */
export const ProviderChip = ({ slim = false }: ProviderChipProps) => {
    const provider = useProviderChoice();
    const width = slim ? 'w-40' : 'w-60';

    if (provider.isLoading) return <MicroSkeleton className={cn('h-7 rounded-md', width)} />;
    if (!provider.hasProviders) return null;

    const title = `Поставщик документов: ${provider.currentName ?? 'не выбран'}`;

    if (!provider.canChoose) {
        return (
            <span
                title={title}
                className={cn('flex h-7 min-w-0 items-center rounded-md border border-dashed px-2 text-xs', width)}
            >
                <ProviderChipLabel name={provider.currentName} slim={slim} />
            </span>
        );
    }

    return (
        <Select value={provider.currentId ?? undefined} onValueChange={provider.set}>
            <SelectTrigger
                size="sm"
                aria-label="Поставщик документов"
                title={title}
                className={cn('h-7 min-w-0 gap-1 border-dashed px-2 text-xs', width)}
            >
                <SelectValue className="min-w-0" placeholder="Поставщик">
                    <ProviderChipLabel name={provider.currentName} slim={slim} />
                </SelectValue>
            </SelectTrigger>
            <TruncatedSelectContent>
                {provider.options.map(option => (
                    <TruncatedSelectItem key={option.value} value={option.value} label={option.label} />
                ))}
            </TruncatedSelectContent>
        </Select>
    );
};
