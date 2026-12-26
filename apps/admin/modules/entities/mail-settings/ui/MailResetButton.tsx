'use client';

import { useState } from 'react';
import { Button } from '@workspace/ui/components/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import { MAIL_RESET_TEXT as TEXT } from '../consts/mail-settings.const';
import { useResetMailSettings } from '../lib/hooks/use-mail-settings';

interface MailResetButtonProps {
    envAvailable: boolean;
    onDone: () => void;
}

/** «Вернуть настройки сервера» с подтверждением. */
export const MailResetButton = ({ envAvailable, onDone }: MailResetButtonProps) => {
    const [open, setOpen] = useState(false);
    const reset = useResetMailSettings(onDone);

    return (
        <>
            <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
                {TEXT.action}
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{TEXT.title}</DialogTitle>
                        <DialogDescription
                            className={envAvailable ? undefined : 'text-destructive'}
                        >
                            {envAvailable ? TEXT.description : TEXT.noEnvDescription}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            {TEXT.cancel}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={reset.isPending}
                            onClick={() => reset.mutate(undefined, { onSuccess: () => setOpen(false) })}
                        >
                            {TEXT.confirm}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};
