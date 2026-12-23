'use client';

import { ToneBadge } from '@workspace/april-ui';
import { Spinner } from '@workspace/april-ui/feedback';
import { isDigestBusy, type DigestStatus } from '@/modules/entities/digest';
import { busyWithDataText, formatGeneratedAt } from '../lib/toolbar.util';

interface DigestStatusBadgeProps {
    status: DigestStatus;
    hasData: boolean;
    /** На экране не все разделы — часть ещё считается (дайджест по частям). */
    partsPending: boolean;
    generatedAt?: string;
    autoRefresh: boolean;
}

/**
 * Состояние сборки: очередь / момент обновления / ошибка. Когда данные уже
 * на экране, пересчёт и догрузка частей показываются тихой подписью без
 * спиннера (что именно догружается — значки у подвкладок).
 */
export const DigestStatusBadge = ({
    status,
    hasData,
    partsPending,
    generatedAt,
    autoRefresh,
}: DigestStatusBadgeProps) => {
    const busy = isDigestBusy(status);
    if (busy && !hasData) {
        return (
            <ToneBadge tone="info" variant="soft" size="sm">
                <Spinner size="sm" />
                {status === 'queued' ? 'Считаем день…' : 'Загрузка…'}
            </ToneBadge>
        );
    }
    if (status === 'error') {
        return (
            <ToneBadge tone="destructive" variant="soft" size="sm">
                Ошибка расчёта
            </ToneBadge>
        );
    }
    const updated = formatGeneratedAt(generatedAt);
    if (busy) {
        return (
            <ToneBadge tone="muted" variant="soft" size="sm" title={updated ?? undefined}>
                {busyWithDataText(partsPending)}
            </ToneBadge>
        );
    }
    if (!updated) return null;
    return (
        <ToneBadge
            tone="muted"
            variant="soft"
            size="sm"
            title={autoRefresh ? 'Сегодняшний день обновляется автоматически каждые 5 минут' : undefined}
        >
            {updated}
            {autoRefresh && ' · авто 5 мин'}
        </ToneBadge>
    );
};
