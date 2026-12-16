'use client';

import type { ReactNode } from 'react';
import {
    Popover,
    PopoverAnchor,
    PopoverContent,
} from '@workspace/ui/components/popover';

interface DownloadNoticeProps {
    /** Текст уведомления; null — закрыто. */
    notice: string | null;
    onClose: () => void;
    /** Кнопка выгрузки: уведомление всплывает под ней. */
    children: ReactNode;
}

/**
 * Короткое уведомление о выгрузке под кнопкой «Скачать в Excel»
 * (например, «Планы не загрузились — файл выгружен без планов»).
 * Закрывается кликом мимо, Esc или само (useDownloadNotice); фокус не
 * перехватывает.
 */
export const DownloadNotice = ({
    notice,
    onClose,
    children,
}: DownloadNoticeProps) => (
    <Popover
        open={notice !== null}
        onOpenChange={open => {
            if (!open) onClose();
        }}
    >
        <PopoverAnchor asChild>{children}</PopoverAnchor>
        <PopoverContent
            side="bottom"
            align="end"
            role="status"
            onOpenAutoFocus={event => event.preventDefault()}
            className="w-auto max-w-xs px-3 py-2 text-sm"
        >
            {notice}
        </PopoverContent>
    </Popover>
);
