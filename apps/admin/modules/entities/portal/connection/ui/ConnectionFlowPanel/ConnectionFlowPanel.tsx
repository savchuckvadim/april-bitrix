'use client';

import { useConnectionFlow } from '../../lib/hooks/use-connection-flow';
import { ConnectionFlowHeader } from './components/ConnectionFlowHeader';
import { ConnectionStepList } from './components/ConnectionStepList';

interface ConnectionFlowPanelProps {
    portalId: number;
}

/**
 * Вкладка «Подключение» портала: шаги подключения к April по порядку, у
 * каждого — статус, что сделать и рабочий блок из вкладок «Ключи» и
 * «Кабинет». Сервер без статусов — шаги по умолчанию, блоки работают.
 */
export const ConnectionFlowPanel = ({ portalId }: ConnectionFlowPanelProps) => {
    const flow = useConnectionFlow(portalId);

    return (
        <div className="flex flex-col gap-4">
            <ConnectionFlowHeader
                state={flow.state}
                steps={flow.steps}
                error={flow.error}
                isFetching={flow.isFetching}
                onRefresh={flow.refetch}
            />
            {flow.state !== 'loading' && (
                // Новое состояние (статусы появились) — заново раскрыть текущий шаг.
                <ConnectionStepList key={flow.state} portalId={portalId} steps={flow.steps} />
            )}
        </div>
    );
};
