'use client';

import { useCallback } from 'react';
import { toast } from 'sonner';
import { KPI_SHEET_ACCOUNT_TEXT } from '../../consts/kpi-sheet.const';

/**
 * Копирование адреса служебной учётной записи: «скопирован» — тостом;
 * буфер недоступен (http, старый браузер) — подсказка выделить вручную,
 * адрес и так на экране.
 */
export const useCopyEmail = () =>
    useCallback((email: string) => {
        // Вне https буфера нет вовсе — writeText упал бы синхронно.
        const clipboard: Clipboard | undefined = navigator.clipboard;
        if (!clipboard) {
            toast.error(KPI_SHEET_ACCOUNT_TEXT.copyFailed);
            return;
        }
        clipboard.writeText(email).then(
            () => toast.success(KPI_SHEET_ACCOUNT_TEXT.copied),
            () => toast.error(KPI_SHEET_ACCOUNT_TEXT.copyFailed),
        );
    }, []);
