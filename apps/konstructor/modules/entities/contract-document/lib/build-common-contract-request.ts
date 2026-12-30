import type { RootState } from '@/modules/app/model/store';
import type { ContractGenerateRequest, ContractSpecificationItem } from '../model/dto';
import { buildContractVariantCore } from './build-contract-core';
import { buildUnitContractGenerateRequest, coreInputOf } from './build-contract-request';
import type { ContractUnit } from './contract-units';
import { selectContractUnits } from './select-contract-units';

const specificationOf = (state: RootState, unit: ContractUnit): ContractSpecificationItem[] =>
    state.contractDocument.units[unit.key]?.specification ?? [];

/**
 * Запрос одного договора на все варианты комплекта. Общие поля (сделка, номер,
 * даты, реквизиты, поставщик) — с экрана, верхний уровень — первый вариант: по
 * нему бэк выбирает шаблон. Каждый вариант идёт в `variants` со своими
 * строками, итогом и спецификацией, стоимость договора бэк складывает.
 * Нет вариантов или хотя бы один собрать нельзя — null.
 */
export const buildCommonContractRequest = (state: RootState): ContractGenerateRequest | null => {
    const { units } = selectContractUnits(state);
    const [lead] = units;
    if (!lead) return null;
    const base = buildUnitContractGenerateRequest(state, lead, {
        contractNumber: state.contractDocument.contractNumber,
        specification: specificationOf(state, lead),
    });
    const variants = units.flatMap(
        unit =>
            buildContractVariantCore({
                ...coreInputOf(state, unit.general),
                variantSmartId: unit.variantSmartId,
                title: unit.title,
                specification: specificationOf(state, unit),
            }) ?? [],
    );
    return base && variants.length === units.length ? { ...base, variants } : null;
};
