'use client';

import { useMemo } from 'react';
import {
    selectIsRealSuperUser,
    selectIsViewAs,
    selectRealUser,
    useAppSelector,
} from '@/modules/app';
import type { DataImportActor, DataImportViewer } from '@/modules/entities/data-import';
import { dataImportEmployeeNames, type DataImportEmployees } from '../lib/data-import-employees';
import { useDataImportEmployees } from './use-data-import-employees';

/** Всё, что разделу нужно от приложения: портал, кто смотрит, сотрудники. */
export interface DataImportContext {
    domain: string | null;
    /** Портал и реальный сотрудник фрейма; приложение ещё не готово — null. */
    actor: DataImportActor | null;
    viewer: DataImportViewer;
    employees: DataImportEmployees;
    /** Структура отделов загружена: от неё права и имена. */
    ready: boolean;
}

/**
 * Контекст раздела из стора. Действует всегда РЕАЛЬНЫЙ пользователь фрейма:
 * ключ сессии портала выдан ему, и бэк сверяет с ним requesterUserId. В
 * «Смотреть как…» запись закрыта (viewer.isViewAs), а смотреть можно.
 * Сотрудники для выбора ответственных — все активные сотрудники портала
 * (ручка бэка), не только структура отделов продаж.
 */
export const useDataImportContext = (): DataImportContext => {
    const domain = useAppSelector(state => state.app.domain) || null;
    const realUser = useAppSelector(selectRealUser);
    const isSuperUser = useAppSelector(selectIsRealSuperUser);
    const isViewAs = useAppSelector(selectIsViewAs);
    const departments = useAppSelector(state => state.department.departments);
    const status = useAppSelector(state => state.department.status);
    const portal = useDataImportEmployees(domain);

    const userId = realUser?.ID ? String(realUser.ID) : '';
    const employees = useMemo<DataImportEmployees>(
        () => ({
            names: dataImportEmployeeNames(departments, realUser, portal.items),
            portal: portal.items,
            loading: portal.loading,
            error: portal.error,
        }),
        [departments, realUser, portal.items, portal.loading, portal.error],
    );
    const viewer = useMemo<DataImportViewer>(
        () => ({ userId, isSuperUser, isViewAs }),
        [userId, isSuperUser, isViewAs],
    );
    const actor = useMemo<DataImportActor | null>(
        () => (domain && userId ? { domain, userId } : null),
        [domain, userId],
    );

    return {
        domain,
        actor,
        viewer,
        employees,
        ready: status === 'ready' || status === 'error',
    };
};
