'use client';

import { useMemo } from 'react';
import {
    placeGroups,
    placeOption,
    scopeWarnings,
    togglePlace,
} from '../../../../lib/view/places.view';
import type { AppWidget, WidgetCatalog } from '../../../../model';
import { WidgetFieldFrame } from '../WidgetFieldFrame';
import { PlaceChip } from './PlaceChip';
import { PlacesPicker } from './PlacesPicker';

interface PlacesFieldProps {
    widget: AppWidget;
    catalog: WidgetCatalog;
    selected: readonly string[];
    error: string | undefined;
    disabled: boolean;
    onChange: (places: string[]) => void;
}

/**
 * «Места встройки»: список с поиском, под ним выбранные места чипами и
 * предупреждение, если на место нет права. Чипы стоят под кнопкой: так
 * открытый список не прыгает, когда их становится больше.
 */
export const PlacesField = ({
    widget,
    catalog,
    selected,
    error,
    disabled,
    onChange,
}: PlacesFieldProps) => {
    const id = `app-widget-${widget.code}-places`;
    const errorId = `${id}-error`;
    const groups = useMemo(
        () => placeGroups(catalog, widget.recommendedPlaces, selected),
        [catalog, widget.recommendedPlaces, selected],
    );
    const chosen = selected.map(code => placeOption(catalog, code));
    const toggle = (code: string) => onChange(togglePlace(selected, code));

    return (
        <WidgetFieldFrame
            id={id}
            errorId={errorId}
            field="places"
            source={widget.places.source}
            error={error}
        >
            <PlacesPicker
                id={id}
                describedBy={error ? errorId : undefined}
                groups={groups}
                selected={selected}
                disabled={disabled}
                onToggle={toggle}
            />
            {chosen.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                    {chosen.map(place => (
                        <PlaceChip
                            key={place.code}
                            place={place}
                            disabled={disabled}
                            onRemove={() => toggle(place.code)}
                        />
                    ))}
                </ul>
            )}
            {scopeWarnings(chosen).map(warning => (
                <p key={warning} className="text-xs text-warning">
                    {warning}
                </p>
            ))}
        </WidgetFieldFrame>
    );
};
