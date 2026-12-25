'use client';

import { Check } from 'lucide-react';
import { CommandItem } from '@workspace/ui/components/command';
import { cn } from '@workspace/ui/lib/utils';
import { PLACES_TEXT as TEXT } from '../../../../consts/app-widgets.const';
import { placeTitle, type PlaceOption } from '../../../../lib/view/places.view';

interface PlaceItemProps {
    place: PlaceOption;
    checked: boolean;
    onToggle: () => void;
}

/** Строка списка мест: отметка, название, код и чего не хватает. */
export const PlaceItem = ({ place, checked, onToggle }: PlaceItemProps) => (
    <CommandItem
        value={place.code}
        aria-checked={checked}
        onSelect={onToggle}
        className="cursor-pointer items-start"
    >
        <Check
            aria-hidden
            className={cn(
                'mt-0.5 size-4',
                checked ? 'opacity-100' : 'opacity-0',
            )}
        />
        <span className="flex min-w-0 flex-1 flex-col">
            <span>{placeTitle(place)}</span>
            {place.name !== null && (
                <code className="font-mono text-xs break-all text-muted-foreground">
                    {place.code}
                </code>
            )}
            {place.missingScope !== null && (
                <span className="text-xs text-warning">
                    {TEXT.needsScope(place.missingScope)}
                </span>
            )}
        </span>
    </CommandItem>
);
