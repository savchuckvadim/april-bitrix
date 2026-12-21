'use client';

import { Button } from '@workspace/ui/components/button';
import type { RqLookupChange } from '../lib/rq-lookup.util';

export interface RqLookupReplaceProps {
    changes: readonly RqLookupChange[];
    onConfirm: () => void;
    onKeep: () => void;
}

/**
 * Поля, где менеджер уже ввёл другое: список «было → станет» и выбор.
 * Пока он не нажал «Заменить», введённое остаётся как есть.
 */
export const RqLookupReplace = ({ changes, onConfirm, onKeep }: RqLookupReplaceProps) => (
    <div className="space-y-2 rounded-md border border-warning/40 p-3 text-sm">
        <p className="font-medium">Эти поля уже заполнены. Заменить данными из реестра?</p>
        <ul className="space-y-1">
            {changes.map(change => (
                <li key={change.code} className="break-words">
                    <span className="text-muted-foreground">{change.label}: </span>
                    {change.current}
                    <span className="text-muted-foreground"> → </span>
                    {change.next}
                </li>
            ))}
        </ul>
        <div className="flex gap-2">
            <Button type="button" size="sm" onClick={onConfirm}>
                Заменить
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={onKeep}>
                Оставить своё
            </Button>
        </div>
    </div>
);
