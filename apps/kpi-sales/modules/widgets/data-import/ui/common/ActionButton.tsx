'use client';

import type { ComponentProps, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { HintTooltip } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';

interface ActionButtonProps {
    children: ReactNode;
    onClick: () => void;
    variant?: ComponentProps<typeof Button>['variant'];
    /** Идёт запрос: крутилка и кнопка ждёт. */
    pending?: boolean;
    /** Почему нельзя — кнопка выключена, причина в подсказке. */
    disabledReason?: string | null;
    disabled?: boolean;
}

/**
 * Кнопка действия раздела: при запросе — крутилка, выключенная по правам или
 * режиму — с подсказкой «почему» (обёртка span: выключенная кнопка не ловит
 * наведение).
 */
export const ActionButton = ({
    children,
    onClick,
    variant = 'default',
    pending = false,
    disabledReason = null,
    disabled = false,
}: ActionButtonProps) => {
    const button = (
        <Button
            size="sm"
            variant={variant}
            disabled={pending || disabled || disabledReason !== null}
            onClick={onClick}
        >
            {pending && <Loader2 className="size-3.5 animate-spin" />}
            {children}
        </Button>
    );
    if (!disabledReason) return button;
    return (
        <HintTooltip lines={[disabledReason]}>
            <span tabIndex={0} className="inline-flex">
                {button}
            </span>
        </HintTooltip>
    );
};
