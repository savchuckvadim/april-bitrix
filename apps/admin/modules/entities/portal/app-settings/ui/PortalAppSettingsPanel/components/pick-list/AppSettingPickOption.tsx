'use client';

import type { ReactNode } from 'react';
import { Checkbox } from '@workspace/ui/components/checkbox';
import type { PickItem } from '../../../../lib/setting-pick-list';

interface AppSettingPickOptionProps {
    item: PickItem;
    checked: boolean;
    onToggle: (id: string, isPicked: boolean) => void;
    /** Пометка после кода. */
    note?: ReactNode;
}

/** Строка выбора: отметка, название и код, который попадёт в настройку. */
export const AppSettingPickOption = ({
    item,
    checked,
    onToggle,
    note,
}: AppSettingPickOptionProps) => (
    <label className="flex items-center gap-2 text-sm">
        <Checkbox
            checked={checked}
            onCheckedChange={state => onToggle(item.id, state === true)}
        />
        {item.name && <span>{item.name}</span>}
        <code className="font-mono text-[11px] text-muted-foreground">
            {item.id}
        </code>
        {note}
    </label>
);
