'use client';

import { useOnecCatalogPanel } from '../../lib/hooks';
import { OnecCatalogImport } from '../OnecCatalogImport';
import { OnecCatalogItems } from '../OnecCatalogItems';
import { OnecCatalogSummary } from '../OnecCatalogSummary';

export interface OnecCatalogPanelProps {
    portalId: number;
}

/**
 * Страница «Справочники 1С»: что загружено, загрузка новой выгрузки с
 * проверкой и таблица элементов выбранного справочника.
 */
export function OnecCatalogPanel({ portalId }: OnecCatalogPanelProps) {
    const panel = useOnecCatalogPanel(portalId);

    return (
        <div className="flex flex-col gap-5">
            <header className="flex flex-col gap-1">
                <h1 className="text-2xl font-bold">Справочники 1С</h1>
                <p className="max-w-3xl text-sm text-muted-foreground">
                    Выгрузка бухгалтера из 1С: комплекты, поставка, блоки,
                    организации, менеджеры, виды договора. По этим элементам
                    настраиваются соответствия, и детализация счёта для 1С
                    получает их GUID.
                </p>
                <p className="text-xs text-muted-foreground">
                    Портал: {panel.domain ?? '…'}
                </p>
            </header>

            <div className="grid items-start gap-5 xl:grid-cols-2">
                <OnecCatalogSummary
                    rows={panel.rows}
                    total={panel.total}
                    selected={panel.catalog}
                    isLoading={panel.isLoading}
                    error={panel.error}
                    onSelect={panel.selectCatalog}
                />
                <OnecCatalogImport portalId={portalId} />
            </div>

            {panel.catalog && (
                <OnecCatalogItems
                    key={panel.catalog}
                    portalId={portalId}
                    catalog={panel.catalog}
                    catalogs={panel.rows}
                    onCatalogChange={panel.selectCatalog}
                />
            )}
        </div>
    );
}
