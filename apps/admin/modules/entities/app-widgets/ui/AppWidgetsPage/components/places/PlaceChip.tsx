'use client';

import { X } from 'lucide-react';
import { PLACES_TEXT as TEXT } from '../../../../consts/app-widgets.const';
import { placeTitle, type PlaceOption } from '../../../../lib/view/places.view';

interface PlaceChipProps {
    place: PlaceOption;
    disabled: boolean;
    onRemove: () => void;
}

/** Выбранное место: название, код мелко и крестик. */
export const PlaceChip = ({ place, disabled, onRemove }: PlaceChipProps) => {
    const title = placeTitle(place);

    return (
        <li className="flex max-w-full items-center gap-1 rounded-md bg-muted py-1 pr-1 pl-2 text-xs">
            <span className="flex min-w-0 flex-col">
                <span className="break-words">{title}</span>
                {place.name !== null && (
                    <code className="font-mono text-[0.6875rem] break-all text-muted-foreground">
                        {place.code}
                    </code>
                )}
            </span>
            <button
                type="button"
                aria-label={TEXT.remove(title)}
                disabled={disabled}
                onClick={onRemove}
                className="shrink-0 cursor-pointer rounded-sm p-1 text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            >
                <X aria-hidden className="size-3" />
            </button>
        </li>
    );
};
