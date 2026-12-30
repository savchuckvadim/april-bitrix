'use client';

import { SmilePlus } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { Popover, PopoverContent, PopoverTrigger } from '@workspace/ui/components/popover';
import type { OfferPdfTextPicture } from '../../model/types';
import { useTextPicturePicker } from './hooks/use-text-picture-picker';
import { TextPictureGrid } from './TextPictureGrid';

export interface TextPicturePickerProps {
    /** Подпись поля, в которое встанет картинка: имена у таких кнопок рядом разные */
    fieldLabel: string;
    /** Помещается ли тег в поле */
    fits: (tag: string) => boolean;
    onPick: (picture: OfferPdfTextPicture) => void;
    /** Окно закрылось: поле решает, забрать ли фокус */
    onCloseAutoFocus: (event: Event) => void;
}

/** Кнопка «Картинка» у текстового поля КП и окно выбора */
export const TextPicturePicker = ({ fieldLabel, fits, onPick, onCloseAutoFocus }: TextPicturePickerProps) => {
    const picker = useTextPicturePicker({ fits, onPick });
    return (
        <Popover open={picker.open} onOpenChange={picker.setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Картинка в поле «${fieldLabel}»`}
                    className="h-6 px-2 text-xs text-muted-foreground"
                >
                    <SmilePlus aria-hidden />
                    Картинка
                </Button>
            </PopoverTrigger>
            <PopoverContent
                align="end"
                onCloseAutoFocus={onCloseAutoFocus}
                className="flex max-h-96 w-96 max-w-[90vw] flex-col gap-2 overflow-y-auto p-2"
            >
                <TextPictureGrid
                    pictures={picker.pictures}
                    loading={picker.loading}
                    failed={picker.failed}
                    fits={fits}
                    onPick={picker.pick}
                />
                <p className="px-1 text-xs text-muted-foreground">{picker.hint}</p>
            </PopoverContent>
        </Popover>
    );
};
