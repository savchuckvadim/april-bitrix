'use client';

import { cn } from '@workspace/ui/lib/utils';
import type { RecipientInnNote as RecipientInnNoteData } from '../lib/recipient-inn-note.util';

export interface RecipientInnNoteProps {
    note: RecipientInnNoteData;
    onRestore: () => void;
}

/** Строка под ИНН в «Кому»: откуда ИНН и, если он свой, кнопка «вернуть из реквизитов». */
export const RecipientInnNote = ({ note, onRestore }: RecipientInnNoteProps) => (
    <span className="flex flex-wrap items-baseline gap-x-2">
        <span className={cn(note.kind === 'invalid' && 'text-destructive')}>{note.text}</span>
        {note.canRestore ? (
            <button type="button" onClick={onRestore} className="text-primary underline-offset-2 hover:underline">
                вернуть из реквизитов
            </button>
        ) : null}
    </span>
);
