'use client';

import { useCallback, useEffect, useState } from 'react';
import type {
    DataImportCompanyAction,
    DataImportMatchedAction,
    DataImportNewAction,
    DataImportWriteForm,
} from '@/modules/entities/data-import';
import { initialWriteForm, withOverride } from '../lib/data-import-write-form';

export interface WriteFormResult {
    form: DataImportWriteForm;
    setNewCompanies: (action: DataImportNewAction) => void;
    setMatchedCompanies: (action: DataImportMatchedAction) => void;
    setResponsibles: (ids: string[]) => void;
    /** base — решение по умолчанию для этой компании (см. companyDecision). */
    setOverride: (
        groupKey: string,
        action: DataImportCompanyAction,
        base: DataImportCompanyAction,
    ) => void;
}

/**
 * Выбор перед записью: решения для новых и совпавших компаний, точечные
 * решения и ответственные. Другая загрузка — выбор с нуля.
 */
export const useWriteForm = (importId: string | null): WriteFormResult => {
    const [form, setForm] = useState<DataImportWriteForm>(initialWriteForm);

    useEffect(() => {
        setForm(initialWriteForm());
    }, [importId]);

    const setNewCompanies = useCallback(
        (newCompanies: DataImportNewAction) => setForm(prev => ({ ...prev, newCompanies })),
        [],
    );
    const setMatchedCompanies = useCallback(
        (matchedCompanies: DataImportMatchedAction) =>
            setForm(prev => ({ ...prev, matchedCompanies })),
        [],
    );
    const setResponsibles = useCallback(
        (responsibleIds: string[]) => setForm(prev => ({ ...prev, responsibleIds })),
        [],
    );
    const setOverride = useCallback(
        (groupKey: string, action: DataImportCompanyAction, base: DataImportCompanyAction) =>
            setForm(prev => withOverride(prev, groupKey, action, base)),
        [],
    );

    return { form, setNewCompanies, setMatchedCompanies, setResponsibles, setOverride };
};
