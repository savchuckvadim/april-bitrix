'use client';

import { useState } from 'react';
import { Button } from '@workspace/ui/components/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import { DELETE_CHECK_TEXT as TEXT } from './delete-check.const';
import type { DeleteTarget } from './delete-check.types';
import { DeleteCheckBody } from './DeleteCheckBody';
import { useEntityDeletion } from './use-entity-deletion';

/** Отдельный спокойный блок внизу страницы и окно удаления. */
export const DeleteEntitySection = ({ target }: { target: DeleteTarget }) => {
    const [open, setOpen] = useState(false);
    const deletion = useEntityDeletion(target, open);
    const { texts } = target;

    const change = (next: boolean) => {
        if (deletion.isDeleting) return;
        deletion.reset();
        setOpen(next);
    };

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
            <p className="text-sm text-muted-foreground">{texts.description}</p>
            <Button size="sm" variant="outline" onClick={() => change(true)}>
                {texts.action}
            </Button>
            <Dialog open={open} onOpenChange={change}>
                <DialogContent className="max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {texts.dialogTitle(deletion.check?.title ?? '')}
                        </DialogTitle>
                        <DialogDescription>{texts.description}</DialogDescription>
                    </DialogHeader>
                    <DeleteCheckBody texts={texts} deletion={deletion} />
                    <Button variant="ghost" size="sm" onClick={() => change(false)}>
                        {TEXT.close}
                    </Button>
                </DialogContent>
            </Dialog>
        </div>
    );
};
