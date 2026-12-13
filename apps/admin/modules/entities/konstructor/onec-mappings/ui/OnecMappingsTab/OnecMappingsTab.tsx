'use client';

import { Wand2 } from 'lucide-react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { useOnecMappingsTab } from '../../lib/hooks';
import type {
    OnecMappingDraft,
    OnecMappingDraftUpdate,
    OnecMappingEntityType,
    OnecMappingTab,
} from '../../model';
import { OnecMappingsBody } from './components/OnecMappingsBody';
import { OnecMappingsSaveBar } from './components/OnecMappingsSaveBar';

export interface OnecMappingsTabProps {
    portalId: number;
    tab: OnecMappingTab;
    draft: OnecMappingDraft;
    updateDraft: (type: OnecMappingEntityType, update: OnecMappingDraftUpdate) => void;
}

/** Вкладка одного типа сущности: автоподбор, таблица, сохранение черновика. */
export function OnecMappingsTab({ portalId, tab, draft, updateDraft }: OnecMappingsTabProps) {
    const mapping = useOnecMappingsTab({ portalId, entityType: tab.type, draft, updateDraft });

    return (
        <SectionCard
            title={tab.label}
            description={tab.description}
            wrapActions
            actions={
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={mapping.isFilling || mapping.isLoading || mapping.isSaving}
                    onClick={mapping.fill}
                >
                    <Wand2 className="size-3.5" />
                    {mapping.isFilling ? 'Заполняем…' : 'Заполнить подсказками'}
                </Button>
            }
        >
            <div className="flex flex-col gap-4">
                <OnecMappingsBody tab={tab} mapping={mapping} />
                <OnecMappingsSaveBar
                    changesCount={mapping.changesCount}
                    isSaving={mapping.isSaving}
                    onSave={mapping.save}
                    onDiscard={mapping.discard}
                />
            </div>
        </SectionCard>
    );
}
