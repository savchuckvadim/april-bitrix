'use client';

import {
    BitrixAppGate,
    BitrixAppInstall,
} from '@/modules/entities/portal/cabinet';

/** Шаг «Установка»: открыть приложение на портале и проверить подключение. */
export const ConnectionInstallStep = ({ portalId }: { portalId: number }) => (
    <BitrixAppGate portalId={portalId}>
        {data => <BitrixAppInstall portalId={portalId} data={data} />}
    </BitrixAppGate>
);
