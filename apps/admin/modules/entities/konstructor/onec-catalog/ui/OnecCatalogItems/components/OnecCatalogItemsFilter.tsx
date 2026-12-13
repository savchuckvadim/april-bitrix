'use client';

import { BlurCommitInput, SelectField, SwitchField } from '@workspace/april-ui/fields';
import { Label } from '@workspace/ui/components/label';
import { catalogOptions } from '../../../lib/onec-catalog-summary.util';
import type { OnecCatalogSummary } from '../../../model';

export interface OnecCatalogItemsFilterProps {
    catalog: string;
    catalogs: OnecCatalogSummary[];
    onCatalogChange: (catalog: string) => void;
    search: string;
    onSearchChange: (search: string) => void;
    includeRemoved: boolean;
    onIncludeRemovedChange: (value: boolean) => void;
}

/** Фильтры таблицы: справочник, поиск по Enter, удалённые. */
export function OnecCatalogItemsFilter({
    catalog,
    catalogs,
    onCatalogChange,
    search,
    onSearchChange,
    includeRemoved,
    onIncludeRemovedChange,
}: OnecCatalogItemsFilterProps) {
    return (
        <div className="grid items-end gap-3 md:grid-cols-[minmax(12rem,16rem)_1fr_minmax(14rem,18rem)]">
            <SelectField
                id="onec-catalog-select"
                label="Справочник"
                options={catalogOptions(catalogs)}
                value={catalog}
                onChange={onCatalogChange}
            />
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="onec-catalog-search">Поиск</Label>
                <BlurCommitInput
                    id="onec-catalog-search"
                    value={search}
                    onCommit={onSearchChange}
                    placeholder="Имя, код или GUID, затем Enter"
                />
            </div>
            <SwitchField
                id="onec-catalog-removed"
                label="Показать удалённые"
                hint="Элементы, которых нет в последней выгрузке"
                checked={includeRemoved}
                onChange={onIncludeRemovedChange}
            />
        </div>
    );
}
