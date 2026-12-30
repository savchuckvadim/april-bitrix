'use client';

import { Loader2 } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import type { OfferPdfTextPicture } from '../../model/types';

export interface TextPictureGridProps {
    pictures: OfferPdfTextPicture[];
    loading: boolean;
    failed: boolean;
    /** Помещается ли тег в поле: остальные картинки закрыты */
    fits: (tag: string) => boolean;
    onPick: (picture: OfferPdfTextPicture) => void;
}

/** Картинки списком: такие же, как в КП; подпись — слово тега */
export const TextPictureGrid = ({ pictures, loading, failed, fits, onPick }: TextPictureGridProps) => {
    if (loading) {
        return (
            <div role="status" aria-label="Загружаем картинки" className="flex justify-center py-8">
                <Loader2 aria-hidden className="size-6 animate-spin text-muted-foreground" />
            </div>
        );
    }
    if (failed) {
        return (
            <p role="alert" className="p-2 text-sm text-muted-foreground">
                Картинки не загрузились. Закройте список и откройте ещё раз.
            </p>
        );
    }
    return (
        <div className="grid grid-cols-4 gap-1">
            {pictures.map(picture => (
                <Button
                    key={picture.code}
                    type="button"
                    variant="ghost"
                    disabled={!fits(picture.tag)}
                    onClick={() => onPick(picture)}
                    className="h-auto flex-col gap-1.5 px-1 py-2 text-xs font-normal"
                >
                    {/* картинка приходит с бэка строкой data URL, next/image её не оптимизирует */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={picture.image} alt="" className="size-9" />
                    {picture.word}
                </Button>
            ))}
        </div>
    );
};
