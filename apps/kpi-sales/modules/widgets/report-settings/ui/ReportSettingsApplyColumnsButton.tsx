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
import { DEFAULT_COLUMNS_TEXT } from '../consts/report-settings-default-columns.texts';

const T = DEFAULT_COLUMNS_TEXT.confirm;

interface ReportSettingsApplyColumnsButtonProps {
    disabled: boolean;
    onConfirm: () => void;
}

/**
 * «Применить всем» с подтверждением: действие меняет таблицу у всех
 * сотрудников портала, случайного клика для него мало.
 */
export const ReportSettingsApplyColumnsButton = ({
    disabled,
    onConfirm,
}: ReportSettingsApplyColumnsButtonProps) => {
    const [open, setOpen] = useState(false);
    const confirm = () => {
        setOpen(false);
        onConfirm();
    };
    return (
        <>
            <Button size="sm" disabled={disabled} onClick={() => setOpen(true)}>
                {DEFAULT_COLUMNS_TEXT.applyToAll}
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{T.title}</DialogTitle>
                        <DialogDescription>{T.text}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setOpen(false)}
                        >
                            {T.no}
                        </Button>
                        <Button size="sm" onClick={confirm}>
                            {T.yes}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};
