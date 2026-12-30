'use client';

import { useCallback, useState } from 'react';
import { useCachedList } from '../../../hooks/use-cached-list';
import { TEXT_PICTURE_HINT, TEXT_PICTURE_TIGHT_HINT } from '../../../lib/text-picture-texts';
import { getTextPictures } from '../../../lib/text-pictures-cache';
import type { OfferPdfTextPicture } from '../../../model/types';

export interface TextPicturePickerParams {
    /** Помещается ли тег в поле */
    fits: (tag: string) => boolean;
    onPick: (picture: OfferPdfTextPicture) => void;
}

/** Окно выбора картинки: за списком ходим при первом открытии, выбор закрывает окно */
export const useTextPicturePicker = ({ fits, onPick }: TextPicturePickerParams) => {
    const [open, setOpen] = useState(false);
    const { items, loading, error } = useCachedList(open, getTextPictures);

    const pick = useCallback(
        (picture: OfferPdfTextPicture) => {
            onPick(picture);
            setOpen(false);
        },
        [onPick],
    );

    return {
        open,
        setOpen,
        pictures: items,
        loading,
        failed: error !== null,
        hint: items.every(picture => fits(picture.tag)) ? TEXT_PICTURE_HINT : TEXT_PICTURE_TIGHT_HINT,
        pick,
    };
};
