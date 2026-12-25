'use client';

import { useState } from 'react';
import { ChevronsUpDown } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@workspace/ui/components/popover';
import { cn } from '@workspace/ui/lib/utils';
import { PLACES_TEXT as TEXT } from '../../../../consts/app-widgets.const';
import type { PlaceGroup } from '../../../../lib/view/places.view';
import { PlacesList } from './PlacesList';

interface PlacesPickerProps {
    id: string;
    /** id текста ошибки; ошибки нет — `undefined`. */
    describedBy: string | undefined;
    groups: readonly PlaceGroup[];
    selected: readonly string[];
    disabled: boolean;
    onToggle: (code: string) => void;
}

/** Кнопка «Выбрано мест: N» и список с поиском; после отметки не закрывается. */
export const PlacesPicker = ({
    id,
    describedBy,
    groups,
    selected,
    disabled,
    onToggle,
}: PlacesPickerProps) => {
    const [open, setOpen] = useState(false);
    const isEmpty = selected.length === 0;

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    id={id}
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    aria-invalid={Boolean(describedBy)}
                    aria-describedby={describedBy}
                    disabled={disabled}
                    className="w-full justify-between font-normal"
                >
                    <span className={cn(isEmpty && 'text-muted-foreground')}>
                        {isEmpty ? TEXT.choose : TEXT.chosen(selected.length)}
                    </span>
                    <ChevronsUpDown
                        aria-hidden
                        className="size-4 shrink-0 opacity-50"
                    />
                </Button>
            </PopoverTrigger>
            {/* Содержимое живёт, пока список открыт: поиск каждый раз пустой. */}
            <PopoverContent
                align="start"
                className="w-96 max-w-(--radix-popover-content-available-width) p-0"
            >
                <PlacesList
                    groups={groups}
                    selected={selected}
                    onToggle={onToggle}
                />
            </PopoverContent>
        </Popover>
    );
};
