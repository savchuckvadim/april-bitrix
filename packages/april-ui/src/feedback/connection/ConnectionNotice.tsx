'use client';

import { ConnectionNoticePill } from './ConnectionNoticePill';
import { useConnectionNotice } from './hooks/use-connection-notice';

/**
 * «Связь восстанавливается, подождите» — пока наш бэкенд не отвечает.
 *
 * Монтируется один раз в провайдерах приложения, СНАРУЖИ его ErrorBoundary:
 * экран ошибки не должен убирать плашку. Что считать обрывом, решает
 * `trackConnection` — без него компонент ничего не рисует.
 */
export const ConnectionNotice = () => {
    const phase = useConnectionNotice();

    return phase ? <ConnectionNoticePill phase={phase} /> : null;
};
