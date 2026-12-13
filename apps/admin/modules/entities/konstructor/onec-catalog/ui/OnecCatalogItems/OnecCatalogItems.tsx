'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import { ListPager } from '@/modules/shared/ui/list-pager';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { useOnecCatalogItems } from '../../lib/hooks';
import type { OnecCatalogSummary } from '../../model';
import { OnecCatalogItemEditDialog } from '../OnecCatalogItemEdit';
import { OnecCatalogItemsFilter } from './components/OnecCatalogItemsFilter';
import { OnecCatalogItemsTable } from './components/OnecCatalogItemsTable';

export interface OnecCatalogItemsProps {
    portalId: number;
    catalog: string;
    /** Справочники сводки — для переключателя. */
    catalogs: OnecCatalogSummary[];
    onCatalogChange: (catalog: string) => void;
}

/** Элементы справочника: поиск, удалённые, правка руками и восстановление. */
export function OnecCatalogItems({
    portalId,
    catalog,
    catalogs,
    onCatalogChange,
}: OnecCatalogItemsProps) {
    const table = useOnecCatalogItems(portalId, catalog);

    return (
        <SectionCard
            title={`Элементы справочника «${catalog}»`}
            description="Правка руками живёт до следующей загрузки: если в выгрузке значение другое, загрузка вернёт его."
        >
            <div className="flex flex-col gap-4">
                <OnecCatalogItemsFilter
                    catalog={catalog}
                    catalogs={catalogs}
                    onCatalogChange={onCatalogChange}
                    search={table.search}
                    onSearchChange={table.changeSearch}
                    includeRemoved={table.includeRemoved}
                    onIncludeRemovedChange={table.changeIncludeRemoved}
                />
                {table.error && (
                    <p className="text-sm text-destructive">
                        {getApiErrorMessage(table.error, 'Элементы не загрузились')}
                    </p>
                )}
                {table.pageInfo && (
                    <ListPager
                        page={table.pageInfo.page}
                        pageSize={table.pageInfo.pageSize}
                        total={table.pageInfo.total}
                        loading={table.isFetching}
                        onChange={table.setPage}
                    />
                )}
                <OnecCatalogItemsTable
                    items={table.items}
                    isLoading={table.isLoading}
                    showRequisites={table.showRequisites}
                    restoringId={table.restoringId}
                    onEdit={table.startEdit}
                    onRestore={table.restore}
                />
            </div>
            <OnecCatalogItemEditDialog
                portalId={portalId}
                item={table.editing}
                onClose={table.stopEdit}
            />
        </SectionCard>
    );
}
