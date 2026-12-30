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

/** Откуда редактор спецификации берёт значения и куда пишет правки: живой договор или единица. */
export interface SpecificationSource {
    status: ContractFormStatus;
    error: string | null;
    specification: readonly ContractSpecificationItem[];
    contractForm: readonly ContractFormField[];
    /** План срока и сумм этого договора; null — договора в сборке нет */
    plan: ContractTermPlan | null;
    /** Гарантов несколько, и договор печатает каждый своим блоком (isPrintedByGarant) */
    printedByGarant: boolean;
    onChange: (code: string, value: string) => void;
    /** Запросить форму ещё раз после сбоя */
    onRetry: () => void;
}

/** Блоки Гарантов бэк собирает из их комплектов: правка общей строки туда не попадёт. */
export const PRINTED_BY_GARANT_NOTE =
    'В наборе несколько Гарантов, договор печатает каждый отдельным блоком. Название, наполнение, сервисы ' +
    'и поставка берутся из комплекта Гаранта: правки этих строк здесь в договор не попадут.';

/**
 * Спецификация договора для показа: основные строки (правятся), суммы общей
 * формы и подробности по разделам. Одна логика на живой договор и на каждую
 * договорную единицу, различается только источник значений.
 */
export const useSpecificationView = ({
    status,
    error,
    specification,
    contractForm,
    plan,
    printedByGarant,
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
        note: printedByGarant ? PRINTED_BY_GARANT_NOTE : null,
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
