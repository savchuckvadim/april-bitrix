'use client';

import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { usePortal } from '@/modules/entities/portal';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { DataTable, type Column } from '@/modules/shared/ui/data-table';
import { DATA_IMPORT_TEXT } from '../../consts/data-import.const';
import {
    buildInstallRequest,
    buildMappingRequest,
    rowsByEntity,
} from '../../lib/data-import-view';
import {
    useDataImportFields,
    useInstallDataImportField,
    useRefreshDataImportFields,
    useSaveDataImportMapping,
} from '../../lib/hooks/use-data-import-fields';
import type { DataImportFieldRow } from '../../model';
import { DataImportFieldCell } from './components/DataImportFieldCell';
import { DataImportInstallDialog } from './components/DataImportInstallDialog';
import { DataImportLimits } from './components/DataImportLimits';
import { DataImportMapDialog } from './components/DataImportMapDialog';
import { DataImportRowActions } from './components/DataImportRowActions';
import { DataImportStatusCell } from './components/DataImportStatusCell';

/**
 * «Импорт данных» портала: куда «Загрузка данных» kpi-sales пишет каждую
 * колонку (поле портала или наше поле), сопоставление, установка нашего
 * поля и лимиты загрузки.
 */
export const DataImportPanel = ({ portalId }: { portalId: number }) => {
    const portal = usePortal(portalId);
    const domain = portal.data?.domain || undefined;
    const fields = useDataImportFields(domain);
    const refresh = useRefreshDataImportFields(domain);
    const saveMapping = useSaveDataImportMapping();
    const install = useInstallDataImportField();
    const [mapRow, setMapRow] = useState<DataImportFieldRow | null>(null);
    const [installRow, setInstallRow] = useState<DataImportFieldRow | null>(
        null,
    );
    const busy =
        saveMapping.isPending || install.isPending || refresh.isPending;
    const rows = useMemo(
        () => rowsByEntity(fields.data?.rows ?? []),
        [fields.data],
    );

    const columns = useMemo<Column<DataImportFieldRow>[]>(
        () => [
            {
                id: 'column',
                header: DATA_IMPORT_TEXT.column,
                cell: row => <span className="font-medium">{row.label}</span>,
                className: 'w-56',
            },
            {
                id: 'status',
                header: DATA_IMPORT_TEXT.status,
                cell: row => <DataImportStatusCell row={row} />,
                className: 'w-72',
            },
            {
                id: 'field',
                header: DATA_IMPORT_TEXT.field,
                cell: row =>
                    domain ? <DataImportFieldCell row={row} domain={domain} /> : null,
            },
            {
                id: 'actions',
                header: DATA_IMPORT_TEXT.actions,
                cell: row => (
                    <DataImportRowActions
                        row={row}
                        busy={busy}
                        onMap={setMapRow}
                        onUnmap={target =>
                            domain &&
                            saveMapping.mutate(
                                buildMappingRequest(domain, target.column, null),
                            )
                        }
                        onInstall={setInstallRow}
                    />
                ),
            },
        ],
        [domain, busy, saveMapping],
    );

    if (portal.isLoading) {
        return <p className="text-sm text-muted-foreground">{DATA_IMPORT_TEXT.portalLoading}</p>;
    }
    if (!domain) {
        return <p className="text-sm text-muted-foreground">{DATA_IMPORT_TEXT.noDomain}</p>;
    }

    return (
        <div className="space-y-4">
            <SectionCard
                title={`${DATA_IMPORT_TEXT.title} · ${domain}`}
                description={DATA_IMPORT_TEXT.description}
                actions={
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={busy || fields.isFetching}
                        onClick={() => refresh.mutate()}
                    >
                        <RefreshCw className="size-4" aria-hidden />
                        {refresh.isPending
                            ? DATA_IMPORT_TEXT.refreshing
                            : DATA_IMPORT_TEXT.refresh}
                    </Button>
                }
            >
                {fields.isError && (
                    <p className="mb-3 text-sm text-destructive">
                        {DATA_IMPORT_TEXT.loadError}: {getApiErrorMessage(fields.error)}
                    </p>
                )}
                {fields.data && fields.data.warnings.length > 0 && (
                    <div className="mb-3 rounded-md border border-warning/40 p-3 text-sm">
                        <p className="font-medium">{DATA_IMPORT_TEXT.warningsTitle}</p>
                        <ul className="list-disc pl-5">
                            {fields.data.warnings.map(warning => (
                                <li key={warning}>{warning}</li>
                            ))}
                        </ul>
                    </div>
                )}
                <div className="space-y-6">
                    <section className="space-y-2">
                        <h3 className="text-sm font-semibold">
                            {DATA_IMPORT_TEXT.sectionCompany}
                        </h3>
                        <DataTable
                            data={rows.company}
                            columns={columns}
                            isLoading={fields.isLoading}
                            emptyMessage={DATA_IMPORT_TEXT.loading}
                        />
                    </section>
                    {rows.contact.length > 0 && (
                        <section className="space-y-2">
                            <h3 className="text-sm font-semibold">
                                {DATA_IMPORT_TEXT.sectionContact}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                {DATA_IMPORT_TEXT.contactHint}
                            </p>
                            <DataTable data={rows.contact} columns={columns} />
                        </section>
                    )}
                </div>
            </SectionCard>

            <DataImportLimits portalId={portalId} />

            <DataImportMapDialog
                row={mapRow}
                domain={domain}
                pending={saveMapping.isPending}
                onClose={() => setMapRow(null)}
                onSave={fieldName =>
                    mapRow &&
                    saveMapping.mutate(
                        buildMappingRequest(domain, mapRow.column, fieldName),
                        { onSuccess: () => setMapRow(null) },
                    )
                }
            />
            <DataImportInstallDialog
                row={installRow}
                domain={domain}
                pending={install.isPending}
                onClose={() => setInstallRow(null)}
                onConfirm={() =>
                    installRow &&
                    install.mutate(buildInstallRequest(domain, installRow.column), {
                        onSettled: () => setInstallRow(null),
                    })
                }
            />
        </div>
    );
};
