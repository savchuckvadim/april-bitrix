'use client';

import { useMemo, useState } from 'react';
import {
    contractSumsOf,
    specificationDetails,
    visibleSpecification,
    type ContractFormField,
    type ContractFormStatus,
    type ContractSpecificationItem,
    type ContractTermPlan,
} from '@/modules/entities/contract-document';
import { groupSpecificationDetails, specificationSums } from '../lib/specification-sections.util';

/** Откуда редактор спецификации берёт значения и куда пишет правки: живой договор, единица или отчёт. */
export interface SpecificationSource {
    status: ContractFormStatus;
    error: string | null;
    specification: readonly ContractSpecificationItem[];
    contractForm: readonly ContractFormField[];
    /** План срока и сумм этого договора; null — договора в сборке нет */
    plan: ContractTermPlan | null;
    /** Какие правки в документ не попадут; null — попадут все */
    note: string | null;
    onChange: (code: string, value: string) => void;
    /** Запросить форму ещё раз после сбоя */
    onRetry: () => void;
}

/**
 * Спецификация договора для показа: основные строки (правятся), суммы общей
 * формы и подробности по разделам. Одна логика на живой договор, на каждую
 * договорную единицу и на отчёт о поставке, различается только источник значений.
 */
export const useSpecificationView = ({
    status,
    error,
    specification,
    contractForm,
    plan,
    note,
    onChange,
    onRetry,
}: SpecificationSource) => {
    const [isExpanded, setExpanded] = useState(false);
    const items = useMemo(() => visibleSpecification(specification), [specification]);
    const sections = useMemo(() => groupSpecificationDetails(specificationDetails(specification)), [specification]);
    const sums = useMemo(() => specificationSums(contractForm, plan && contractSumsOf(plan)), [contractForm, plan]);

    return {
        isLoading: status === 'loading' || status === 'idle',
        error: status === 'error' ? error : null,
        note,
        items,
        sums,
        sections,
        isExpanded,
        setExpanded,
        setValue: onChange,
        retry: onRetry,
    };
};

export type SpecificationView = ReturnType<typeof useSpecificationView>;
