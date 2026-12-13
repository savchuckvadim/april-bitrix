'use client';

import { Button } from '@workspace/ui/components/button';
import { saveButtonLabel } from '../../../lib/onec-mapping-view.util';

export interface OnecMappingsSaveBarProps {
    changesCount: number;
    isSaving: boolean;
    onSave: () => void;
    onDiscard: () => void;
}

/** Сохранение черновика вкладки; прилипает к низу, пока таблица длинная. */
export function OnecMappingsSaveBar({
    changesCount,
    isSaving,
    onSave,
    onDiscard,
}: OnecMappingsSaveBarProps) {
    return (
        <footer className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t bg-card pt-3 pb-1">
            <Button type="button" disabled={changesCount === 0 || isSaving} onClick={onSave}>
                {saveButtonLabel(changesCount, isSaving)}
            </Button>
            <Button
                type="button"
                variant="ghost"
                disabled={changesCount === 0 || isSaving}
                onClick={onDiscard}
            >
                Отменить правки
            </Button>
            {changesCount > 0 && (
                <span className="text-xs text-muted-foreground">Правки ещё не сохранены.</span>
            )}
        </footer>
    );
}
