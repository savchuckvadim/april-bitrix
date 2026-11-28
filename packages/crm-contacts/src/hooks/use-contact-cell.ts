'use client';

import { useState } from 'react';

export interface UseContactCellParams {
    /** Значение можно отправлять; пустое значение проверку не проходит само. */
    isValid?: (value: string) => boolean;
    onCommit: (value: string) => void;
}

/**
 * Ячейка таблицы с правкой на месте: значение уходит наружу по blur, но только
 * корректное. Отклонённое значение остаётся в поле с пометкой ошибки, пока его
 * не поправят: тихо отбросить набранное нельзя.
 */
export const useContactCell = ({ isValid, onCommit }: UseContactCellParams) => {
    const [rejected, setRejected] = useState(false);

    return {
        rejected,
        commit: (value: string) => {
            const next = value.trim();
            if (next !== '' && isValid && !isValid(next)) {
                setRejected(true);
                return;
            }
            setRejected(false);
            onCommit(next);
        },
    };
};
