'use client';

import { Link2Off } from 'lucide-react';
import { EmptyState } from '@workspace/april-ui/feedback';
import { Alert, AlertDescription } from '@workspace/ui/components/alert';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import type { OnecMappingsTabState } from '../../../lib/hooks';
import type { OnecMappingTab } from '../../../model';
import { OnecMappingsTable } from '../../OnecMappingsTable';

export interface OnecMappingsBodyProps {
    tab: OnecMappingTab;
    mapping: OnecMappingsTabState;
}

/** Содержимое вкладки по состоянию: загрузка, ошибка, пусто или таблица. */
export function OnecMappingsBody({ tab, mapping }: OnecMappingsBodyProps) {
    if (mapping.isLoading) {
        return <p className="text-sm text-muted-foreground">Загрузка…</p>;
    }
    if (mapping.error) {
        return (
            <p className="text-sm text-destructive">
                {getApiErrorMessage(mapping.error, 'Соответствия не загрузились')}
            </p>
        );
    }
    if (mapping.rows.length === 0) {
        return <EmptyState icon={Link2Off} title={tab.emptyText} />;
    }

    return (
        <>
            <p className="text-xs text-muted-foreground">{mapping.stats}</p>
            {mapping.emptyCatalogs.length > 0 && (
                <Alert>
                    <AlertDescription>
                        Пустые справочники: {mapping.emptyCatalogs.join(', ')}.
                        Загрузите выгрузку на странице «Справочники 1С», иначе
                        выбирать не из чего.
                    </AlertDescription>
                </Alert>
            )}
            {mapping.optionsError && (
                <p className="text-sm text-destructive">
                    Элементы справочников не загрузились:{' '}
                    {getApiErrorMessage(mapping.optionsError)}
                </p>
            )}
            <OnecMappingsTable
                columns={mapping.columns}
                rows={mapping.rows}
                optionsLoading={mapping.optionsLoading}
                disabled={mapping.isSaving}
                onPick={mapping.pick}
                onAccept={mapping.accept}
                onClear={mapping.clear}
            />
        </>
    );
}
