import type { RootState } from '@/modules/app/model/store';
import { selectCatalog } from '../../catalog';
import { CONTRACT_TERM_BLOCKER } from './build-contract-request';
import { commonContractProblem, commonContractTermsOf } from './common-contract-check.util';
import type { ContractUnit } from './contract-units';
import { commonTemplateCheckOf } from './select-contract-layout';
import { selectContractTermPlans } from './select-contract-term-plans';
import { contractGenerateBlocker, selectContractUnits } from './select-contract-units';
import { unitFormBlocker, unitFormsBlocker } from './unit-form-blocker.util';

/**
 * Почему договор сейчас не собрать, по раскладкам экрана: подпись к
 * заблокированной кнопке; null — можно. К проверкам сборки и участников
 * (contractGenerateBlocker) добавляется готовность спецификации: до ответа бэка
 * в договор ушли бы строки прежней сборки.
 */

/** Причина неактивной кнопки, пока бэк собирает спецификацию открытой сборки. */
export const SPECIFICATION_LOADING_REASON = 'Спецификация договора ещё загружается';

/** Причина неактивной кнопки, пока бэк не ответил, что печатает шаблон. */
export const TEMPLATE_CHECKING_REASON = 'Проверяю шаблон договора';

/**
 * Один договор по открытой сборке. Сбой загрузки спецификации его не держит:
 * ошибка видна в её карточке, пустые места договора бэк заполняет прочерками.
 */
export const singleContractBlocker = (state: RootState): string | null => {
    const { formStatus } = state.contractDocument;
    const isAwaited = formStatus === 'idle' || formStatus === 'loading';
    return contractGenerateBlocker(state) ?? (isAwaited ? SPECIFICATION_LOADING_REASON : null);
};

/** Отдельный договор одного варианта. */
export const unitContractBlocker = (
    state: RootState,
    unit: Pick<ContractUnit, 'key' | 'title'>,
): string | null => contractGenerateBlocker(state) ?? unitFormBlocker(unit, state.contractDocument.units[unit.key]);

/** Отдельные договоры всех вариантов сразу. */
export const separateContractsBlocker = (state: RootState): string | null =>
    contractGenerateBlocker(state) ?? unitFormsBlocker(selectContractUnits(state).units, state.contractDocument.units);

/**
 * Один договор на все варианты: спецификации готовы, условия вариантов одни и
 * бэк ответил о шаблоне. Спросить о шаблоне не удалось — кнопка доступна,
 * отказать может сам бэк.
 */
export const commonContractBlocker = (state: RootState): string | null => {
    const waiting = separateContractsBlocker(state);
    if (waiting) return waiting;
    const plans = selectContractTermPlans(state).units;
    if (plans.some(unit => !unit.plan || unit.plan.months === null)) return CONTRACT_TERM_BLOCKER;
    const { units } = selectContractUnits(state);
    const problem = commonContractProblem(commonContractTermsOf(selectCatalog(state), units, plans));
    if (problem) return problem;
    return commonTemplateCheckOf(state)?.status === 'loading' ? TEMPLATE_CHECKING_REASON : null;
};
