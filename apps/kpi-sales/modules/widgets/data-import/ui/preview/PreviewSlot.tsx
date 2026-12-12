'use client';

import { Spinner } from '@workspace/april-ui';
import { DATA_IMPORT_TEXT } from '@/modules/entities/data-import';
import type { DataImportPreviewResult } from '@/modules/feature/data-import';
import { NoteText } from '../common/NoteText';
import { PreviewCard } from './PreviewCard';

interface PreviewSlotProps {
    preview: DataImportPreviewResult;
    atStart: boolean;
    names: ReadonlyMap<string, string>;
    onOpenImport: (importId: string) => void;
}

/** Место предпросмотра: пока грузится — подпись, не вышло — почему, иначе карточка. */
export const PreviewSlot = ({ preview, atStart, names, onOpenImport }: PreviewSlotProps) => {
    if (preview.preview) {
        return (
            <PreviewCard preview={preview.preview} atStart={atStart} names={names} onOpenImport={onOpenImport} />
        );
    }
    if (preview.error) return <NoteText kind="warning">{preview.error}</NoteText>;
    if (!preview.loading) return null;
    return (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner />
            {DATA_IMPORT_TEXT.preview.loading}
        </div>
    );
};
