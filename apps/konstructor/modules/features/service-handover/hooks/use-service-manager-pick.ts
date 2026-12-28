'use client';

import { useState } from 'react';
import { EMPLOYEE_DIALOG_UNAVAILABLE, pickServiceManager } from '../lib/service-manager';
import type { ServiceManager } from '../model/types';

/** Выбор менеджера ОС в окне Битрикса. Закрыли окно без выбора — остаётся прежний. */
export const useServiceManagerPick = (onPick: (manager: ServiceManager) => void) => {
    const [note, setNote] = useState<string | null>(null);

    const pick = async () => {
        const manager = await pickServiceManager();
        if (manager === EMPLOYEE_DIALOG_UNAVAILABLE) {
            setNote('Список сотрудников открывается только внутри Битрикса');
            return;
        }
        setNote(null);
        if (manager) onPick(manager);
    };

    return { note, pick };
};
