'use client';

import { useState } from 'react';
import { useAppDispatch } from '@/modules/app';
import {
    loadPortalView,
    portalViewActions,
    savePortalView,
    useCanEditPortalTableView,
    useCanEditPortalView,
    usePortalView,
    type PortalViewSaveBody,
} from '@/modules/feature/portal-view';
import type { ReportTableHeaderMode } from '@/modules/feature/report-table-view';
import type { CallViewSettings } from '@/modules/entities/call-view';
import {
    addTagColumn,
    changeTagColumnTag,
    removeTagColumn,
    setClientTypeCommerceMerge,
    setClientTypeSplit,
    setTagIndicator,
    setTasksOverdueEnabled,
} from '../lib/report-settings-breakdowns';
import { setCallView } from '../lib/report-settings-call-view';
import {
    setCommerceType,
    setSentToDecisionEnabled,
    setTakenToWorkEnabled,
} from '../lib/report-settings-tag-indicators';
import {
    eventColumnCodes,
    setDefaultColumnShown,
    showAllDefaultColumns,
} from '../lib/report-settings-default-columns';
import {
    setTableGroups,
    setTableHeaderMode,
} from '../lib/report-settings-table-view';
import {
    buildSaveBody,
    canTurnBadgeOff,
    formFromView,
    isFormDirty,
    resetBadgesToDefault,
    setBadgeMain,
    setChartsEnabled,
    setTabVisible,
    type ReportSettingsCatalog,
    type ReportSettingsForm,
} from '../lib/report-settings-form';
import {
    resetLabel,
    setDecisionCallsEnabled,
    setDueEnabled,
    setLabel,
    setPlanColumnShown,
    setAirtimeMerged,
    setPlanColumnsSwitch,
    type PlanColumnsSwitch,
} from '../lib/report-settings-indicators';
import type { ReportSettingsBreakdownsActions } from './use-report-settings-breakdowns';
import type { ReportSettingsDefaultColumnsActions } from './use-report-settings-default-columns';

const NO_CATALOG: ReportSettingsCatalog = { badges: [], indicators: [] };

/**
 * Состояние страницы настроек: форма поверх сохранённых настроек портала,
 * признак «есть что сохранять», сохранение и повторная загрузка. Когда
 * настройки в сторе меняются (загрузка, успешное сохранение), форма
 * начинается заново с них — ответ бэка главнее черновика.
 */
export const useReportSettingsForm = () => {
    const dispatch = useAppDispatch();
    const portal = usePortalView();
    const canEdit = useCanEditPortalView();
    const canEditTableView = useCanEditPortalTableView();
    const catalog: ReportSettingsCatalog = portal.options ?? NO_CATALOG;
    const { badges } = catalog;
    const tags = portal.options?.tags ?? [];

    const [form, setForm] = useState<ReportSettingsForm>(() => formFromView(portal.view));
    const [syncedView, setSyncedView] = useState(portal.view);
    const [saved, setSaved] = useState(false);

    if (syncedView !== portal.view) {
        setSyncedView(portal.view);
        setForm(formFromView(portal.view));
    }

    const change = (next: ReportSettingsForm) => {
        setForm(next);
        setSaved(false);
        if (portal.error) dispatch(portalViewActions.clearError());
    };

    const breakdowns: ReportSettingsBreakdownsActions = {
        setTasksOverdueEnabled: enabled => change(setTasksOverdueEnabled(form, enabled)),
        addTagColumn: () => change(addTagColumn(form, tags)),
        removeTagColumn: tag => change(removeTagColumn(form, tag)),
        changeTagColumnTag: (from, to) => change(changeTagColumnTag(form, from, to)),
        setTagIndicator: (tag, base, on) => change(setTagIndicator(form, tag, base, on)),
        setClientTypeSplit: (code, on) => change(setClientTypeSplit(form, code, on)),
        setClientTypeCommerceMerge: on => change(setClientTypeCommerceMerge(form, on)),
        setTakenToWorkEnabled: enabled => change(setTakenToWorkEnabled(form, enabled)),
        setCommerceType: (code, on) => change(setCommerceType(form, code, on)),
        setSentToDecisionEnabled: enabled => change(setSentToDecisionEnabled(form, enabled)),
    };

    const save = async (extra: Pick<PortalViewSaveBody, 'applyColumnsToAll'> = {}) => {
        const body = { ...buildSaveBody(portal.view, form, catalog), ...extra };
        setSaved(await dispatch(savePortalView(body)));
    };

    const defaultColumns: ReportSettingsDefaultColumnsActions = {
        setShown: (code, shown) =>
            change(
                setDefaultColumnShown(
                    form,
                    eventColumnCodes(catalog.indicators),
                    code,
                    shown,
                ),
            ),
        showAll: () => change(showAllDefaultColumns(form)),
        // Ответ сервера начинает форму заново, поэтому вместе с колонками
        // сохраняются и остальные правки — иначе они бы потерялись.
        applyToAll: () => void save({ applyColumnsToAll: true }),
    };

    return {
        portal,
        canEdit,
        canEditTableView,
        form,
        saved,
        dirty: isFormDirty(portal.view, form, catalog),
        setTabVisible: (code: string, visible: boolean) =>
            change(setTabVisible(form, code, visible)),
        setChartsEnabled: (enabled: boolean) => change(setChartsEnabled(form, enabled)),
        setBadgeMain: (id: string, on: boolean) => change(setBadgeMain(form, badges, id, on)),
        canTurnBadgeOff: (id: string) => canTurnBadgeOff(form, badges, id),
        resetBadges: () => change(resetBadgesToDefault(form)),
        setLabel: (key: string, value: string) => change(setLabel(form, key, value)),
        resetLabel: (key: string) => change(resetLabel(form, key)),
        setDueEnabled: (enabled: boolean) => change(setDueEnabled(form, enabled)),
        setDecisionCallsEnabled: (enabled: boolean) =>
            change(setDecisionCallsEnabled(form, enabled)),
        setAirtimeMerged: (enabled: boolean) => change(setAirtimeMerged(form, enabled)),
        setPlanColumnsSwitch: (flag: PlanColumnsSwitch, on: boolean) =>
            change(setPlanColumnsSwitch(form, flag, on)),
        setPlanColumnShown: (code: string, shown: boolean) =>
            change(setPlanColumnShown(form, code, shown)),
        breakdowns,
        defaultColumns,
        setCallView: (patch: Partial<CallViewSettings>) => change(setCallView(form, patch)),
        setTableGroups: (groups: boolean) => change(setTableGroups(form, groups)),
        setTableHeaderMode: (mode: ReportTableHeaderMode) =>
            change(setTableHeaderMode(form, mode)),
        save: () => save(),
        retryLoad: () => dispatch(loadPortalView()),
    };
};
