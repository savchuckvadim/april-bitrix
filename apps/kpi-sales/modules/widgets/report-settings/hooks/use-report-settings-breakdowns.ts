'use client';

import { useMemo } from 'react';
import {
    clientTypeSplitViews,
    tagColumnRowViews,
    type BreakdownsCatalog,
} from '../lib/report-settings-breakdown-rows';
import { freeTags } from '../lib/report-settings-breakdowns';
import type { ReportSettingsIndicatorsForm } from '../lib/report-settings-indicators';

/** Действия формы над составом колонок таблицы событий. */
export interface ReportSettingsBreakdownsActions {
    setTasksOverdueEnabled: (enabled: boolean) => void;
    addTagColumn: () => void;
    removeTagColumn: (tag: string) => void;
    changeTagColumnTag: (from: string, to: string) => void;
    setTagIndicator: (tag: string, base: string, on: boolean) => void;
    setClientTypeSplit: (code: string, on: boolean) => void;
    setClientTypeCommerceMerge: (on: boolean) => void;
    setTakenToWorkEnabled: (enabled: boolean) => void;
    setCommerceType: (code: string, on: boolean) => void;
    setSentToDecisionEnabled: (enabled: boolean) => void;
}

/**
 * Строки карточек подколонок из формы и справочников портала. Свои
 * названия из формы действуют на подписи сразу, до сохранения.
 */
export const useReportSettingsBreakdowns = (
    form: ReportSettingsIndicatorsForm,
    catalog: BreakdownsCatalog,
) => {
    const tagRows = useMemo(() => tagColumnRowViews(form, catalog), [form, catalog]);
    const splitChoices = useMemo(() => clientTypeSplitViews(form, catalog), [form, catalog]);
    return {
        tagRows,
        splitChoices,
        /** Есть признак портала, который ещё не добавлен. */
        canAddTag: freeTags(form, catalog.tags).length > 0,
    };
};
