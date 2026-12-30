import type { RootState } from '@/modules/app/model/store';
import { resolveSupply, selectCatalog } from '../../catalog';
import { selectComplectMode } from '../../complect-variant';
import { COMPLECT_MODE } from '../../complect-variant/model/dto';
import { selectClientType } from '../../deal';
import { contractTypeOf, hasComplectSections } from '../../document-payload';
import { toOfferClientType } from '../../offer-document';
import { findMainRow, type RowSet } from '../../row-set';
import type { ContractTemplateScope } from '../model/dto';
import type { ContractTemplateCheck } from '../model/types';
import { contractTemplateKey } from './contract-template-scope.util';
import { selectContractUnits } from './select-contract-units';

/** По каким признакам бэк выберет шаблон для этого набора строк; чего-то не хватает — null. */
export const contractTemplateScopeOf = (state: RootState, general: RowSet): ContractTemplateScope | null => {
    const catalog = selectCatalog(state);
    const provider = state.documentProvider.current;
    const main = findMainRow(general);
    const contract = main && catalog.contracts.byCode[main.refs.contractCode];
    const supply = main && resolveSupply(catalog, main.refs.supplyCode);
    if (!state.app.domain || !provider || !contract || !supply) return null;
    return {
        domain: state.app.domain,
        providerId: Number(provider.id) || 0,
        contractType: contractTypeOf(contract),
        clientType: toOfferClientType(selectClientType(state)),
        supplyType: supply.type,
    };
};

/** Проверка шаблона для набора строк; ещё не спрашивали — undefined. */
export const contractTemplateCheckOf = (state: RootState, general: RowSet): ContractTemplateCheck | undefined => {
    const scope = contractTemplateScopeOf(state, general);
    return scope ? state.contractDocument.templates[contractTemplateKey(scope)] : undefined;
};

/**
 * Наборы строк, чьи договоры зависят от разметки шаблона: наборы с несколькими
 * Гарантами и первый вариант общего договора. Шаблон общего договора может
 * оказаться на один комплект, тогда договоры раздельные и у каждого свой шаблон.
 */
const setsToCheck = (state: RootState): RowSet[] => {
    const { units } = selectContractUnits(state);
    const [lead] = units;
    if (!lead) return [state.rowSet.general].filter(hasComplectSections);
    const withSections = units.map(unit => unit.general).filter(hasComplectSections);
    return selectComplectMode(state) === COMPLECT_MODE.single_contract
        ? [lead.general, ...withSections]
        : withSections;
};

/**
 * Какие шаблоны спросить у бэка на экране договора, без повторов. Договору с
 * одним Гарантом разметка шаблона безразлична, запроса по нему нет.
 */
export const contractTemplateScopesOf = (state: RootState): ContractTemplateScope[] => {
    const scopes = setsToCheck(state).flatMap(general => contractTemplateScopeOf(state, general) ?? []);
    return [...new Map(scopes.map(scope => [contractTemplateKey(scope), scope])).values()];
};

/**
 * Печатает ли договор каждого Гаранта набора своим блоком. Тогда название,
 * наполнение и поставка Гарантов берутся из их комплектов, и правки этих строк
 * в спецификации в договор не попадают.
 */
export const isPrintedByGarant = (state: RootState, general: RowSet): boolean =>
    hasComplectSections(general) && contractTemplateCheckOf(state, general)?.supportsGarants === true;
