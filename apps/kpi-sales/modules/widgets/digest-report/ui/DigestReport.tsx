'use client';

import { Suspense } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { isTodayIso } from '@/modules/entities/digest';
import {
    selectIsSnapshotShown,
    SnapshotNote,
} from '@/modules/feature/report-snapshot';
import { useDigestAutoRefresh } from '../hooks/use-digest-auto-refresh';
import { useDigestReport } from '../hooks/use-digest-report';
import { DigestToolbar } from '../digest-toolbar';
import { DigestBody } from './DigestBody';
import { DigestErrorState } from './DigestErrorState';
import { DigestPresentationsDemand } from './DigestPresentationsDemand';
import { DigestSkeleton } from './DigestSkeleton';

/**
 * Вкладка «Дайджест»: день по сотрудникам — итоги и подвкладки (часы,
 * сотрудники, рейтинг, план дня, презентации, продажи, лента). Данные:
 * entities/digest (очередь + WS + поллинг), период — свой (день), сегодняшний
 * день тихо обновляется раз в 5 минут.
 */
export const DigestReport = () => {
    const digest = useDigestReport();
    const { autoRefreshEnabled } = useDigestAutoRefresh();
    const date = useAppSelector(state => state.digest.date);
    // День показан из браузера: время цифр говорит подпись снимка, а не
    // «Данные на…» прошлого ответа.
    const isSnapshot = useAppSelector(selectIsSnapshotShown('digest'));

    return (
        <div className="space-y-4">
            {/* Подвкладка из URL (useSearchParams) — свой Suspense, без разметки. */}
            <Suspense fallback={null}>
                <DigestPresentationsDemand />
            </Suspense>
            <DigestToolbar
                status={digest.status}
                hasData={!!digest.data}
                partsPending={digest.partsPending}
                generatedAt={digest.data?.generatedAt}
                dataAsOf={isSnapshot ? null : digest.data?.dataAsOf}
                isToday={isTodayIso(date)}
                autoRefresh={autoRefreshEnabled}
                warnings={digest.data?.warnings ?? []}
                truncated={!!digest.data?.truncated}
                onRefresh={digest.refresh}
            />
            <SnapshotNote scope="digest" />
            {digest.isError && (
                <DigestErrorState message={digest.error} onRetry={digest.refresh} />
            )}
            {!digest.data && !digest.isError && (
                <DigestSkeleton queued={digest.isQueued} />
            )}
            {digest.data && (
                // Подвкладка живёт в URL (useSearchParams) — нужен Suspense.
                <Suspense fallback={<DigestSkeleton queued={false} />}>
                    <DigestBody report={digest.data} />
                </Suspense>
            )}
        </div>
    );
};
