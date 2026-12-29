import { FC } from 'react';
import { Button } from '@workspace/ui/components/button';
import { cn } from '@workspace/ui/lib/utils';

export interface ItemActionsProps {
    /**
     * `column` — под карточкой плана, когда колонки две.
     * `bar` — полоса у нижнего края, когда колонка одна.
     */
    variant: 'column' | 'bar';
    isSending: boolean;
    /** Почему отчёт не ушёл; пустая строка — всё в порядке. */
    message: string;
    send: () => void;
    cancel: () => void;
}

/** «Отмена» и «Отправить»: на экране всегда один из двух вариантов. */
export const ItemActions: FC<ItemActionsProps> = ({
    variant,
    isSending,
    message,
    send,
    cancel,
}) => (
    <div
        aria-busy={isSending}
        className={cn(
            'flex-col gap-2',
            variant === 'column'
                ? 'hidden md:flex'
                : 'sticky bottom-0 z-10 mt-3 flex border-t border-border bg-background py-2 md:hidden',
        )}
    >
        {/* Ширину кнопок задают доли, а не подпись: «Отправляем…» её не сдвинет. */}
        <div className="flex gap-2">
            <Button
                type="button"
                variant="outline"
                className="min-w-0 flex-1"
                onClick={cancel}
                disabled={isSending}
            >
                Отмена
            </Button>
            <Button
                type="button"
                className="min-w-0 flex-[2] bg-action text-action-foreground hover:bg-action/90"
                onClick={send}
                disabled={isSending}
            >
                {isSending ? 'Отправляем…' : 'Отправить'}
            </Button>
        </div>
        {message && (
            <p role="alert" className="text-sm text-destructive">
                {message}
            </p>
        )}
    </div>
);
