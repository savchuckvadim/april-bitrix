'use client';

import { ToneBadge } from '@workspace/april-ui';
import { useSnapshotNote } from '../hooks/use-snapshot-note';
import type { SnapshotNoteScope } from '../lib/snapshot-note.util';

/**
 * «Цифры на 21.12 18:40 — обновляем…»: на экране цифры прошлого раза из
 * браузера, свежий расчёт идёт. Не удался — «Не удалось обновить, показаны
 * цифры на …» (повтор — кнопкой ошибки рядом). Цифры свежие — ничего.
 */
export const SnapshotNote = ({ scope }: { scope: SnapshotNoteScope }) => {
    const note = useSnapshotNote(scope);
    if (!note) return null;
    return (
        <ToneBadge tone={note.tone} variant="soft" size="sm">
            {note.text}
        </ToneBadge>
    );
};
