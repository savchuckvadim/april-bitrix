'use client';

import { GlassDialog } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import { DialogHeader, DialogTitle } from '@workspace/ui/components/dialog';
import { Loader2 } from 'lucide-react';
import { DATA_IMPORT_TEXT } from '@/modules/entities/data-import';
import { NoteText } from './NoteText';

interface RollbackDialogProps {
    /** Имя файла загрузки, которую откатываем; закрыт — null. */
    fileName: string | null;
    pending: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

const T = DATA_IMPORT_TEXT.rollback;

/**
 * Подтверждение отката в интерфейсе (не браузерный confirm): что удалится и
 * что не вернётся — дописанные поля уже существовавших компаний.
 */
export const RollbackDialog = ({ fileName, pending, onConfirm, onClose }: RollbackDialogProps) => (
    <GlassDialog
        open={fileName !== null}
        onOpenChange={open => {
            if (!open && !pending) onClose();
        }}
        size="xs"
        cardClassName="gap-3"
    >
        <DialogHeader>
            <DialogTitle>{T.title}</DialogTitle>
        </DialogHeader>
        {fileName && <p className="text-sm font-medium break-all">{fileName}</p>}
        <p className="text-sm">{T.body}</p>
        <NoteText kind="warning">{T.note}</NoteText>
        <div className="flex justify-end gap-2 pt-1">
            <Button size="sm" variant="outline" disabled={pending} onClick={onClose}>
                {T.cancel}
            </Button>
            <Button size="sm" variant="destructive" disabled={pending} onClick={onConfirm}>
                {pending && <Loader2 className="size-3.5 animate-spin" />}
                {T.confirm}
            </Button>
        </div>
    </GlassDialog>
);
