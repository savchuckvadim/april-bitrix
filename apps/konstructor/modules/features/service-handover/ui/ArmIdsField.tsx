'use client';

import { X } from 'lucide-react';
import { ToneBadge } from '@workspace/april-ui/badges';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import { useArmIdsInput } from '../hooks/use-arm-ids-input';

export interface ArmIdsFieldProps {
    ids: string[];
    disabled: boolean;
    onChange: (ids: string[]) => void;
}

/** «АРМ id комплекта»: несколько значений, каждое отдельной меткой. */
export const ArmIdsField = ({ ids, disabled, onChange }: ArmIdsFieldProps) => {
    const input = useArmIdsInput(ids, onChange);

    return (
        <div className="space-y-1.5">
            <Label htmlFor="handover-arm-ids">АРМ id комплекта</Label>
            {ids.length ? (
                <ul aria-label="Добавленные id" className="flex flex-wrap gap-1.5">
                    {ids.map(id => (
                        <li key={id}>
                            <ToneBadge tone="complect" variant="soft" size="md">
                                {id}
                                <button
                                    type="button"
                                    aria-label={`Убрать ${id}`}
                                    disabled={disabled}
                                    onClick={() => input.remove(id)}
                                    className="cursor-pointer rounded-sm opacity-70 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
                                >
                                    <X aria-hidden className="size-3" />
                                </button>
                            </ToneBadge>
                        </li>
                    ))}
                </ul>
            ) : null}
            <Input
                id="handover-arm-ids"
                value={input.draft}
                disabled={disabled}
                placeholder="Введите id и нажмите Enter"
                autoComplete="off"
                onChange={event => input.change(event.target.value)}
                onBlur={input.commit}
                onKeyDown={input.onKeyDown}
                onPaste={input.onPaste}
            />
            <p className="text-xs text-muted-foreground">Можно несколько. Запишутся в сделку.</p>
        </div>
    );
};
