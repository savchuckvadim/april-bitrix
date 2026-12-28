'use client';

import { Checkbox } from '@workspace/ui/components/checkbox';
import type { WidgetChoiceGroup } from '../../lib/view/portal-widgets.view';

interface WidgetChoiceListProps {
    groups: readonly WidgetChoiceGroup[];
    picked: readonly string[];
    disabled: boolean;
    onToggle: (code: string, picked: boolean) => void;
}

/** Виджеты с галочками по отделам: название и где встанет. */
export const WidgetChoiceList = ({
    groups,
    picked,
    disabled,
    onToggle,
}: WidgetChoiceListProps) => (
    <div className="grid gap-4 md:grid-cols-2">
        {groups.map(group => (
            <fieldset key={group.title} className="flex flex-col gap-2">
                <legend className="mb-1 text-xs font-medium text-muted-foreground">
                    {group.title}
                </legend>
                {group.widgets.map(widget => (
                    <label
                        key={widget.code}
                        className="flex items-start gap-2 rounded-md border p-2 text-sm"
                    >
                        <Checkbox
                            className="mt-0.5"
                            checked={picked.includes(widget.code)}
                            disabled={disabled}
                            onCheckedChange={checked =>
                                onToggle(widget.code, checked === true)
                            }
                        />
                        <span className="flex flex-col">
                            <span className="font-medium">{widget.title}</span>
                            <span className="text-xs text-muted-foreground">
                                {widget.places}
                            </span>
                        </span>
                    </label>
                ))}
            </fieldset>
        ))}
    </div>
);
