'use client';

import { useMemo, useState } from 'react';
import { Check, UserPlus } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@workspace/ui/components/command';
import { Popover, PopoverContent, PopoverTrigger } from '@workspace/ui/components/popover';
import { cn } from '@workspace/ui/lib/utils';
import {
    DATA_IMPORT_TEXT,
    employeeDetails,
    filterEmployees,
    pickedEmployees,
    toggleEmployee,
    withSelf,
} from '@/modules/entities/data-import';
import type { DataImportEmployees } from '@/modules/feature/data-import';
import { NoteText } from '../common/NoteText';
import { ResponsibleChips } from './ResponsibleChips';

const T = DATA_IMPORT_TEXT.write;

interface ResponsiblePickerProps {
    employees: DataImportEmployees;
    value: readonly string[];
    onChange: (ids: string[]) => void;
    /** Bitrix-id того, кто открыл страницу, — для «Выбрать себя». */
    selfId: string;
    disabled: boolean;
}

/**
 * Ответственные за новые компании: все активные сотрудники портала
 * (руководители и сам пользователь тоже) с поиском по имени, должности и
 * отделу; выбранные — чипами с крестиком; «Выбрать себя» и «Очистить».
 */
export const ResponsiblePicker = ({ employees, value, onChange, selfId, disabled }: ResponsiblePickerProps) => {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const found = useMemo(() => filterEmployees(employees.portal, query), [employees.portal, query]);
    const picked = pickedEmployees(value, employees.portal, employees.names);

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
                <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                        <Button variant="outline" size="sm" disabled={disabled || employees.loading}>
                            <UserPlus className="size-3.5" />
                            {T.responsiblesPlaceholder}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent align="start" className="w-80 p-0">
                        {/* Фильтр свой: ищем и по должности, и по отделу. */}
                        <Command shouldFilter={false}>
                            <CommandInput placeholder={T.responsiblesSearch} value={query} onValueChange={setQuery} />
                            <CommandList>
                                <CommandEmpty>{T.responsiblesNotFound}</CommandEmpty>
                                <CommandGroup>
                                    {found.map(employee => {
                                        const id = String(employee.id);
                                        const details = employeeDetails(employee);
                                        return (
                                            <CommandItem
                                                key={id}
                                                value={id}
                                                onSelect={() => onChange(toggleEmployee(value, id))}
                                                className="cursor-pointer text-xs"
                                            >
                                                <Check
                                                    aria-hidden
                                                    className={cn('size-4 shrink-0', value.includes(id) ? 'opacity-100' : 'opacity-0')}
                                                />
                                                <span className="min-w-0">
                                                    <span className="block truncate">{employee.name}</span>
                                                    {details && (
                                                        <span className="block truncate text-[11px] text-muted-foreground">
                                                            {details}
                                                        </span>
                                                    )}
                                                </span>
                                            </CommandItem>
                                        );
                                    })}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={disabled || !selfId || value.includes(selfId)}
                    onClick={() => onChange(withSelf(value, selfId))}
                >
                    {T.responsiblesSelf}
                </Button>
                <Button variant="ghost" size="sm" disabled={disabled || value.length === 0} onClick={() => onChange([])}>
                    {T.responsiblesClear}
                </Button>
            </div>
            {employees.loading && <NoteText>{T.responsiblesLoading}</NoteText>}
            {employees.error && <NoteText kind="warning">{employees.error}</NoteText>}
            <ResponsibleChips
                picked={picked}
                disabled={disabled}
                onRemove={id => onChange(value.filter(item => item !== id))}
            />
        </div>
    );
};
