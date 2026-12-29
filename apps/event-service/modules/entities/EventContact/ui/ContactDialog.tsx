import { FC, FormEvent, ReactNode } from 'react';
import { Spinner } from '@workspace/april-ui/feedback';
import { GlassDialog } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import {
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';

interface ContactDialogProps {
    title: string;
    description: string;
    /** Почему не сохранилось; пустая строка — ошибки нет. */
    error: string;
    isSaving: boolean;
    onSave: () => void;
    onClose: () => void;
    children: ReactNode;
}

/** Общее окно нового контакта и правки: шапка, поля, ошибка и кнопки. */
export const ContactDialog: FC<ContactDialogProps> = ({
    title,
    description,
    error,
    isSaving,
    onSave,
    onClose,
    children,
}) => {
    const submit = (event: FormEvent) => {
        event.preventDefault();
        // Из окна событие всплывает к форме отчёта, где это окно открыли.
        event.stopPropagation();
        if (!isSaving) onSave();
    };

    return (
        <GlassDialog
            open
            // Закрыть на полпути нельзя: осталось бы неизвестно, сохранилось ли.
            onOpenChange={() => !isSaving && onClose()}
            showCloseButton={!isSaving}
            size="sm"
            intensity="soft"
            cardClassName="max-h-[85vh] gap-4 p-4 sm:p-6"
        >
            <DialogHeader>
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{description}</DialogDescription>
            </DialogHeader>

            <form
                noValidate
                onSubmit={submit}
                className="flex min-h-0 flex-col gap-4"
            >
                {/* Прокручиваются только поля: кнопки видны и в низкой рамке. */}
                <div className="-mx-1 min-h-0 space-y-3 overflow-y-auto px-1 py-1">
                    {children}
                </div>

                {error && (
                    <p role="alert" className="text-sm text-destructive">
                        {error}
                    </p>
                )}

                <div className="flex justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        Отмена
                    </Button>
                    {/* Не disabled: с выключенной кнопки слетает фокус, и после
                        ошибки повторить с клавиатуры было бы неоткуда.
                        min-w — чтобы «Отмена» не ездила при смене надписи. */}
                    <Button
                        type="submit"
                        aria-disabled={isSaving}
                        className="min-w-36 aria-disabled:opacity-50"
                    >
                        {isSaving ? (
                            <>
                                <Spinner size="sm" tone="neutral" />
                                Сохраняем…
                            </>
                        ) : (
                            'Сохранить'
                        )}
                    </Button>
                </div>
            </form>
        </GlassDialog>
    );
};
