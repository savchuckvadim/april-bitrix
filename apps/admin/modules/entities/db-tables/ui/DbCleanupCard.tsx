'use client';

import * as React from 'react';
import { SectionCard } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import type { DbCleanupTargetDto } from '@workspace/nest-admin-api';
import { useDbCleanup } from '../lib/hooks/use-db-tables';
import { bytesLabel, dateLabel, isConfirmed, rowsLabel } from '../lib/db-tables-format';

/**
 * Набор «мёртвых» таблиц: сколько занимает, когда была последняя запись,
 * и очистка с подтверждением — ключ набора вводится руками.
 */
export const DbCleanupCard = ({ target }: { target: DbCleanupTargetDto }) => {
    const [confirm, setConfirm] = React.useState('');
    const cleanup = useDbCleanup();
    const empty = target.totalBytes === 0 && target.approxRows === 0;
    const blocked = Boolean(target.blockReason);
    const ready = isConfirmed(confirm, target.target) && !blocked && !empty;

    const run = () =>
        cleanup.mutate(
            { target: target.target, confirm },
            { onSuccess: () => setConfirm('') },
        );

    return (
        <SectionCard title={`Можно очистить: ${target.label}`} description={target.description}>
            <div className="space-y-3 text-sm">
                <div className="flex flex-wrap gap-x-6 gap-y-1">
                    <span>
                        Занимает <b>{bytesLabel(target.totalBytes)}</b>
                    </span>
                    <span>Строк {rowsLabel(target.approxRows)}</span>
                    <span>Последняя запись: {dateLabel(target.newestRecordAt)}</span>
                </div>
                <p className="text-muted-foreground">Таблицы: {target.tables.join(', ')}</p>

                {blocked && <p className="text-destructive">{target.blockReason}</p>}
                {!blocked && empty && <p className="text-muted-foreground">Таблицы уже пустые.</p>}

                {!blocked && !empty && (
                    <div className="space-y-2">
                        <p>
                            Данные удалятся без возврата (останутся только в резервных копиях). Чтобы
                            подтвердить, введите <b>{target.target}</b>.
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                            <Input
                                className="max-w-xs"
                                value={confirm}
                                placeholder={target.target}
                                onChange={event => setConfirm(event.target.value)}
                                disabled={cleanup.isPending}
                            />
                            <Button variant="destructive" disabled={!ready || cleanup.isPending} onClick={run}>
                                {cleanup.isPending ? 'Очищаю…' : 'Очистить'}
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </SectionCard>
    );
};
