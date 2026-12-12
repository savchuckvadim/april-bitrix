'use client';

import { X } from 'lucide-react';
import { ToneBadge } from '@workspace/april-ui';
import { DATA_IMPORT_TEXT, type DataImportPickedEmployee } from '@/modules/entities/data-import';

const T = DATA_IMPORT_TEXT.write;

interface ResponsibleChipsProps {
    picked: readonly DataImportPickedEmployee[];
    onRemove: (id: string) => void;
    disabled: boolean;
}

/** Выбранные ответственные чипами с крестиком; никого — подпись. */
export const ResponsibleChips = ({ picked, onRemove, disabled }: ResponsibleChipsProps) => {
    if (picked.length === 0) return <p className="text-xs text-muted-foreground">{T.responsiblesNone}</p>;
    return (
        <ul className="flex flex-wrap gap-1.5">
            {picked.map(employee => (
                <li key={employee.id}>
                    <ToneBadge tone="primary" variant="soft" className="pr-0.5">
                        {employee.name}
                        <button
                            type="button"
                            aria-label={T.responsiblesRemove(employee.name)}
                            title={T.responsiblesRemove(employee.name)}
                            disabled={disabled}
                            onClick={() => onRemove(employee.id)}
                            className="rounded p-0.5 hover:bg-foreground/10 disabled:opacity-50"
                        >
                            <X className="size-3" />
                        </button>
                    </ToneBadge>
                </li>
            ))}
        </ul>
    );
};
