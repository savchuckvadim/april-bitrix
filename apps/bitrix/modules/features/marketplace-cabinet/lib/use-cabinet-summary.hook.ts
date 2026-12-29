'use client';

import { useCallback, useEffect, useState } from 'react';
import {
    getCabinetSummary,
    installProduct,
    SessionExpiredError,
    type CabinetSummary,
} from '@workspace/bitrix';

const INSTALL_FAILED = 'Не удалось запустить установку — попробуйте ещё раз';

/**
 * Сводка кабинета (GET /cabinet/summary) и запуск установки части.
 *
 * Установка кнопкой нужна, когда код подключения выпущен без автоматической
 * установки: часть у портала есть, но поля и процессы не ставились.
 * Истёкшую сессию обрабатывает стор — экран сменится сам, здесь молчим.
 */
export const useCabinetSummary = () => {
    const [summary, setSummary] = useState<CabinetSummary | null>(null);
    const [failed, setFailed] = useState(false);
    const [installing, setInstalling] = useState(false);
    const [installError, setInstallError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        getCabinetSummary()
            .then(data => {
                if (!cancelled) setSummary(data);
            })
            .catch(error => {
                if (!cancelled && !(error instanceof SessionExpiredError)) {
                    setFailed(true);
                }
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const install = useCallback(async () => {
        setInstalling(true);
        setInstallError(null);
        try {
            await installProduct();
            // Состояния компонентов поедут в очереди — перечитываем сводку
            setSummary(await getCabinetSummary());
        } catch (error) {
            if (error instanceof SessionExpiredError) return;
            setInstallError(
                error instanceof Error ? error.message : INSTALL_FAILED,
            );
        } finally {
            setInstalling(false);
        }
    }, []);

    return { summary, failed, installing, installError, install };
};
