'use client';

import { useState } from 'react';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import { DELETE_CHECK_TEXT as TEXT } from './delete-check.const';
import type { DeleteTexts, DeletionCheck } from './delete-check.types';
import { canConfirmDeletion } from './delete-check.view';
import { DeleteCheckClose } from './DeleteCheckClose';
import { DeletionItemList } from './DeletionItemList';
import type { EntityDeletion } from './use-entity-deletion';

interface DeleteCheckFormProps {
    check: DeletionCheck;
    texts: DeleteTexts;
    deletion: EntityDeletion;
    onClose: () => void;
}

/** Что исчезнет, подтверждение названием и красная кнопка. */
export const DeleteCheckForm = ({ check, texts, deletion, onClose }: DeleteCheckFormProps) => {
    const [confirmation, setConfirmation] = useState('');
    const allowed = canConfirmDeletion(check, confirmation);

    return (
        <form
            className="space-y-3"
            onSubmit={(event) => {
                event.preventDefault();
                if (allowed && !deletion.isDeleting) deletion.confirm(confirmation);
            }}
        >
            {check.removable.length > 0 ? (
                <DeletionItemList title={texts.removableTitle} items={check.removable} />
            ) : (
                <p className="text-sm text-muted-foreground">{TEXT.nothingRemovable}</p>
            )}
            <p className="text-sm font-medium text-destructive">{TEXT.irreversible}</p>
            <div className="space-y-1">
                <Label htmlFor="delete-confirmation" className="select-text">
                    {texts.confirmLabel(check.title)}
                </Label>
                <Input
                    id="delete-confirmation"
                    value={confirmation}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => setConfirmation(event.target.value)}
                />
            </div>
            <div className="flex justify-end gap-2">
                <DeleteCheckClose onClose={onClose} />
                <Button
                    type="submit"
                    variant="destructive"
                    disabled={!allowed || deletion.isDeleting}
                >
                    {deletion.isDeleting ? TEXT.deleting : TEXT.confirm}
                </Button>
            </div>
        </form>
    );
};
