'use client';

import { FC, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import {
    Command,
    CommandGroup,
    CommandItem,
    CommandList,
} from '@workspace/ui/components/command';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@workspace/ui/components/popover';
import { cn } from '@workspace/ui/lib/utils';
import type { ChoiceChipsProps } from './ChoiceChips';
import { choiceSelectLabel } from './choice-select-label';

export interface ChoiceSelectProps extends ChoiceChipsProps {
    /** Подпись, пока ничего не выбрано. */
    placeholder?: string;
}

/**
 * Множественный выбор выпадающим списком — компактная замена ChoiceChips
 * с ТЕМ ЖЕ контрактом (options/selected/onToggle/invalid): вызывающий
 * переключает вид, не меняя логику выбора (в т. ч. исключающие варианты).
 *
 * Новые схемы (черта checklistChoiceView: 'select', решение владельца
 * 10.12.2026) прячут варианты чек-листа в список. Кегль и высота — как у
 * MicroSelect соседних вопросов. Список после отметки не закрывается:
 * несколько вариантов — за одно раскрытие. MultiCombobox из april-ui не
 * подошёл: у него строка «все» со сбросом выбора, своё переключение и
 * поиск — для фильтров, а не для ответа на вопрос.
 */
export const ChoiceSelect: FC<ChoiceSelectProps> = ({
    options,
    selected,
    onToggle,
    invalid,
    disabled,
    ariaLabel,
    placeholder = 'Выбрать',
}) => {
    const [open, setOpen] = useState(false);
    const label = choiceSelectLabel(options, selected, placeholder);
    const empty = label === placeholder;

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-label={ariaLabel}
                    aria-expanded={open}
                    aria-invalid={invalid}
                    aria-busy={disabled}
                    disabled={disabled}
                    title={empty ? ariaLabel : label}
                    className={cn(
                        'h-6 max-w-56 justify-between gap-1 px-2 py-0 text-[0.6875rem] font-normal [&>svg]:size-3',
                        invalid && 'border-destructive',
                    )}
                >
                    <span
                        className={cn(
                            'truncate',
                            empty && 'text-muted-foreground',
                        )}
                    >
                        {label}
                    </span>
                    <ChevronDown aria-hidden className="shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 p-0">
                <Command>
                    <CommandList>
                        <CommandGroup>
                            {options.map(option => {
                                const isSelected = selected.includes(
                                    option.code,
                                );
                                return (
                                    <CommandItem
                                        key={option.code}
                                        value={`${option.name} ${option.code}`}
                                        onSelect={() => onToggle(option.code)}
                                        className="cursor-pointer text-xs"
                                    >
                                        <Check
                                            aria-hidden
                                            className={cn(
                                                'size-4',
                                                isSelected
                                                    ? 'opacity-100'
                                                    : 'opacity-0',
                                            )}
                                        />
                                        <span className="truncate">
                                            {option.name}
                                        </span>
                                    </CommandItem>
                                );
                            })}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
};
