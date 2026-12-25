'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@workspace/ui/components/command';
import { PLACES_TEXT as TEXT } from '../../../../consts/app-widgets.const';
import {
    customPlaceCode,
    filterPlaceGroups,
    type PlaceGroup,
} from '../../../../lib/view/places.view';
import { PlaceItem } from './PlaceItem';

interface PlacesListProps {
    groups: readonly PlaceGroup[];
    selected: readonly string[];
    onToggle: (code: string) => void;
}

/**
 * Места по группам с поиском по названию и коду; внизу — «Добавить место»
 * для кода, которого нет в списке. Ищем сами, а не через Command: иначе он
 * переставляет группы, и рекомендуемые теряют первое место.
 */
export const PlacesList = ({ groups, selected, onToggle }: PlacesListProps) => {
    const [query, setQuery] = useState('');
    const custom = customPlaceCode(groups, query);

    const addCustom = (code: string) => {
        onToggle(code);
        setQuery('');
    };

    return (
        <Command shouldFilter={false} label={TEXT.search}>
            <CommandInput
                value={query}
                onValueChange={setQuery}
                placeholder={TEXT.search}
            />
            <CommandList>
                <CommandEmpty>{TEXT.empty}</CommandEmpty>
                {filterPlaceGroups(groups, query).map(group => (
                    <CommandGroup key={group.key} heading={group.title}>
                        {group.places.map(place => (
                            <PlaceItem
                                key={place.code}
                                place={place}
                                checked={selected.includes(place.code)}
                                onToggle={() => onToggle(place.code)}
                            />
                        ))}
                    </CommandGroup>
                ))}
                {custom !== null && (
                    <CommandGroup>
                        <CommandItem
                            value={`add-${custom}`}
                            onSelect={() => addCustom(custom)}
                            className="cursor-pointer"
                        >
                            <Plus aria-hidden className="size-4" />
                            <span className="min-w-0 break-all">
                                {TEXT.add(custom)}
                            </span>
                        </CommandItem>
                    </CommandGroup>
                )}
            </CommandList>
        </Command>
    );
};
