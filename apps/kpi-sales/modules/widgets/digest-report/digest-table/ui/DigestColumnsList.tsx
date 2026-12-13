'use client';

import { Button } from '@workspace/ui/components/button';
import { Checkbox } from '@workspace/ui/components/checkbox';
import type { DigestMetricCode } from '@/modules/entities/digest';
import type { DigestColumnOption } from '../lib/digest-table.util';

interface DigestColumnsListProps {
    options: DigestColumnOption[];
    onToggle: (code: DigestMetricCode) => void;
    onShowAll: () => void;
}

/** Колонки таблицы с галочками; «Показать все» возвращает скрытые. */
export const DigestColumnsList = ({ options, onToggle, onShowAll }: DigestColumnsListProps) => (
    <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">Колонки таблицы</p>
            <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                disabled={options.every(option => option.visible)}
                onClick={onShowAll}
            >
                Показать все
            </Button>
        </div>
        <ul className="max-h-80 space-y-1 overflow-y-auto">
            {options.map(option => (
                <li key={option.code}>
                    <label
                        className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-xs hover:bg-muted"
                        title={option.hint ?? undefined}
                    >
                        <Checkbox
                            checked={option.visible}
                            onCheckedChange={() => onToggle(option.code)}
                        />
                        <span>{option.label}</span>
                        {option.hint && (
                            <span className="truncate text-muted-foreground">{option.hint}</span>
                        )}
                    </label>
                </li>
            ))}
        </ul>
    </div>
);
