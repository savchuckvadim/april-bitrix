'use client';

import { useState } from 'react';
import type { CallBadgePillView } from '../../lib/call-badges';
import { CallBadgePill } from './CallBadgePill';
import { CallMoreToggle } from './CallMoreToggle';

interface CallBadgesMoreProps {
    /** Спрятанные плашки «не сделано». */
    pills: CallBadgePillView[];
    onOpenHighlight: (id: string | null) => void;
}

/**
 * Хвост строки плашек: «ещё N», по нажатию — спрятанные плашки и
 * «свернуть». Пункты списка — в том же списке, что и видимые плашки.
 */
export const CallBadgesMore = ({ pills, onOpenHighlight }: CallBadgesMoreProps) => {
    const [open, setOpen] = useState(false);
    return (
        <>
            {open &&
                pills.map(pill => (
                    <li key={pill.key} className="max-w-full">
                        <CallBadgePill pill={pill} onOpenHighlight={onOpenHighlight} />
                    </li>
                ))}
            <li>
                <CallMoreToggle
                    hidden={pills.length}
                    open={open}
                    onToggle={() => setOpen(value => !value)}
                />
            </li>
        </>
    );
};
