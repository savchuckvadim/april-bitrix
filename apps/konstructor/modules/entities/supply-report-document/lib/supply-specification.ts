import type { RootState } from '@/modules/app/model/store';
// чистые модули contract-document прямыми путями: баррель тянет thunk договора
import type { ContractUnit } from '../../contract-document/lib/contract-units';
import { selectContractUnits } from '../../contract-document/lib/select-contract-units';
import type { ContractSpecificationItem } from '../../contract-document/model/dto';
import type { ContractUnitState } from '../../contract-document/model/types';

/** Форма со спецификацией: у открытой сборки и у каждого варианта она устроена одинаково. */
type SpecificationForm = Pick<ContractUnitState, 'formStatus' | 'formError' | 'contractForm' | 'specification'>;

/** Своя форма варианта. Экран договора её не запрашивал, она устарела или не загрузилась — формы нет. */
const unitFormOf = ({ contractDocument }: RootState, { key }: ContractUnit): ContractUnitState | null => {
    const form = contractDocument.units[key];
    return form?.formStatus === 'ready' || form?.formStatus === 'loading' ? form : null;
};

/**
 * Единица открытого варианта, когда его спецификация живёт в ней: варианты
 * проданы вместе, и экран договора уже завёл каждому свою форму. null — её
 * держит форма открытой сборки. Карточка «Спецификация» на экране отчёта и сам
 * отчёт читают одно и то же, поэтому правка из карточки всегда печатается.
 */
export const selectOpenSpecificationUnit = (state: RootState): ContractUnit | null => {
    const open = selectContractUnits(state).units.find(({ isOpen }) => isOpen);
    return open && unitFormOf(state, open) ? open : null;
};

/** Форма, из которой отчёт берёт спецификацию сборки на экране. */
export const openSpecificationFormOf = (state: RootState): SpecificationForm => {
    const unit = selectOpenSpecificationUnit(state);
    return (unit && unitFormOf(state, unit)) ?? state.contractDocument;
};

/**
 * Спецификация сборки на экране с правками менеджера. Устаревшая форма (`idle`)
 * описывает прежнюю сборку, её строки не берутся. Пусто — бэк соберёт
 * спецификацию из набора.
 */
export const openSpecificationOf = (state: RootState): ContractSpecificationItem[] => {
    const { formStatus, specification } = openSpecificationFormOf(state);
    return formStatus === 'idle' ? [] : specification;
};

/** Спецификация варианта, проданного вместе с другими. */
export const unitSpecificationOf = (state: RootState, unit: ContractUnit): ContractSpecificationItem[] =>
    unit.isOpen ? openSpecificationOf(state) : (unitFormOf(state, unit)?.specification ?? []);
