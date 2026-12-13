'use client';

import { useCallback, useState } from 'react';
import { usePortal } from '@/modules/entities/portal/hooks';
import {
    ONEC_MAPPING_ENTITY,
    type OnecMappingDraft,
    type OnecMappingDraftUpdate,
    type OnecMappingEntityType,
} from '../../model';
import { ONEC_MAPPING_TABS } from '../onec-mapping.consts';

const EMPTY_DRAFT: OnecMappingDraft = {};

/**
 * Каркас экрана: активная вкладка и черновики всех вкладок. Черновики
 * живут здесь, поэтому переход на другую вкладку правки не теряет;
 * вкладка с несохранённым помечается.
 */
export const useOnecMappingsPanel = (portalId: number) => {
    const portal = usePortal(portalId);
    const [entityType, setEntityType] = useState<OnecMappingEntityType>(
        ONEC_MAPPING_TABS[0]?.type ?? ONEC_MAPPING_ENTITY.complect,
    );
    const [drafts, setDrafts] = useState<Partial<Record<OnecMappingEntityType, OnecMappingDraft>>>(
        {},
    );

    const updateDraft = useCallback(
        (type: OnecMappingEntityType, update: OnecMappingDraftUpdate) =>
            setDrafts(current => {
                const before = current[type] ?? EMPTY_DRAFT;
                const after = update(before);
                return after === before ? current : { ...current, [type]: after };
            }),
        [],
    );

    return {
        domain: portal.data?.domain,
        tabs: ONEC_MAPPING_TABS,
        entityType,
        changeTab: (value: string) => {
            const tab = ONEC_MAPPING_TABS.find(item => item.type === value);
            if (tab) setEntityType(tab.type);
        },
        draftOf: (type: OnecMappingEntityType) => drafts[type] ?? EMPTY_DRAFT,
        hasDraft: (type: OnecMappingEntityType) => Object.keys(drafts[type] ?? EMPTY_DRAFT).length > 0,
        updateDraft,
    };
};
