'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { isDigestBusy, type DigestStatus } from '@/modules/entities/digest';
import { DigestDayNav } from '@/modules/feature/digest-day-nav';
import { DigestDataAsOf } from './DigestDataAsOf';
import { DigestStatusBadge } from './DigestStatusBadge';
import { DigestWarnings } from './DigestWarnings';

interface DigestToolbarProps {
    status: DigestStatus;
    /** Данные уже на экране — обновление идёт тихо, без прелоадера. */
    hasData: boolean;
    /** На экране не все разделы — часть ещё считается (дайджест по частям). */
    partsPending: boolean;
    generatedAt?: string;
    dataAsOf?: string | null;
    /** Открыт сегодняшний день (подпись «Данные на…» только для него). */
    isToday: boolean;
    /** Сегодняшний день обновляется автоматически. */
    autoRefresh: boolean;
    warnings: string[];
    truncated: boolean;
    onRefresh: () => void;
}

/** Шапка дайджеста: день, состояние сборки, пересчёт, предупреждения. */
export const DigestToolbar = ({
    status,
    hasData,
    partsPending,
    generatedAt,
    dataAsOf,
    isToday,
    autoRefresh,
    warnings,
    truncated,
    onRefresh,
}: DigestToolbarProps) => (
    <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <DigestDayNav />
            <div className="flex items-center gap-2">
                <DigestStatusBadge
                    status={status}
                    hasData={hasData}
                    partsPending={partsPending}
                    generatedAt={generatedAt}
                    autoRefresh={autoRefresh}
                />
                <Button
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1 text-xs"
                    disabled={isDigestBusy(status)}
                    onClick={onRefresh}
                >
                    <RefreshCw className="h-3 w-3" />
                    Пересчитать
                </Button>
            </div>
        </div>
        <DigestDataAsOf dataAsOf={dataAsOf} generatedAt={generatedAt} isToday={isToday} />
        <DigestWarnings warnings={warnings} truncated={truncated} />
    </div>
);
