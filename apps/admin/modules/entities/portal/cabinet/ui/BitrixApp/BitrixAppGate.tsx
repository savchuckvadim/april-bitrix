'use client';

import type { ReactNode } from 'react';
import { BITRIX_APP_TEXT as TEXT } from '../../consts/bitrix-app.const';
import { useCabinetBitrixApp } from '../../lib/hooks/use-cabinet-bitrix-app';
import type { CabinetBitrixAppConnection } from '../../model';

interface BitrixAppGateProps {
    portalId: number;
    children: (data: CabinetBitrixAppConnection) => ReactNode;
}

/**
 * Ждёт состояние подключения и показывает ошибку. Не удалось только
 * перечитать — блоки остаются на прежних данных.
 */
export const BitrixAppGate = ({ portalId, children }: BitrixAppGateProps) => {
    const { data, isLoading } = useCabinetBitrixApp(portalId);

    if (isLoading) {
        return <p className="text-sm text-muted-foreground">{TEXT.loading}</p>;
    }
    if (!data) {
        return <p className="text-sm text-destructive">{TEXT.loadError}</p>;
    }
    return <>{children(data)}</>;
};
