import type { RootState } from '@/modules/app/model/store';
import { selectComplectMode, selectIsSaleModeUnknown } from '../../complect-variant';
import { VARIANTS_RELOAD_HINT } from '../../complect-variant/lib/reload-hint';
import { COMPLECT_MODE } from '../../complect-variant/model/dto';
import type { ContractTemplateCheck } from '../model/types';
import { contractTemplateCheckOf } from './select-contract-template';
import { selectContractUnits } from './select-contract-units';

/**
 * Сколько договоров делает экран:
 *  - `single` — один по открытой сборке;
 *  - `common` — один на все варианты, у каждого своя спецификация;
 *  - `separate` — свой договор у каждого варианта.
 */
export type ContractLayout = 'single' | 'common' | 'separate';

/** Выбран один договор на все варианты, а шаблон рассчитан на один комплект. */
export const TEMPLATE_WITHOUT_SPECIFICATIONS_NOTE =
    'Шаблон этого договора рассчитан на один комплект, поэтому у каждого варианта будет свой договор. ' +
    'Чтобы собрать варианты одним договором, загрузите в админке шаблон с разметкой на несколько спецификаций.';

/** Варианты не загрузились, и чего ждёт сделка, неизвестно: договор идёт по открытой сборке. */
export const VARIANTS_UNKNOWN_NOTE =
    'Варианты комплекта не загрузились: договор пойдёт по открытой сборке. ' +
    `Если вариантов в сделке несколько, ${VARIANTS_RELOAD_HINT}.`;

/** Шаблон общего договора: он один на все варианты и выбирается по первому. */
export const commonTemplateCheckOf = (state: RootState): ContractTemplateCheck | undefined => {
    const [lead] = selectContractUnits(state).units;
    return lead && contractTemplateCheckOf(state, lead.general);
};

/** Выбран режим «Все варианты одним договором» и вариантов два и больше. */
const isCommonRequested = (state: RootState): boolean =>
    selectContractUnits(state).units.length > 0 && selectComplectMode(state) === COMPLECT_MODE.single_contract;

/**
 * Раскладка экрана договора. Общий договор печатает только размеченный шаблон:
 * бэк ответил, что разметки нет, — договоры делаются по вариантам. Пока ответа
 * нет или спросить не удалось, раскладка общая: последнее слово за бэком, он
 * сам откажет с понятной причиной.
 */
export const selectContractLayout = (state: RootState): ContractLayout => {
    if (!selectContractUnits(state).units.length) return 'single';
    if (!isCommonRequested(state)) return 'separate';
    return commonTemplateCheckOf(state)?.supportsSpecifications === false ? 'separate' : 'common';
};

/** Почему при выбранном общем договоре договоры всё же раздельные; null — пояснять нечего. */
export const selectSeparateContractsNote = (state: RootState): string | null =>
    isCommonRequested(state) && selectContractLayout(state) === 'separate' ? TEMPLATE_WITHOUT_SPECIFICATIONS_NOTE : null;

/** Сбой проверки шаблона общего договора: например, шаблона для такого договора нет. */
export const selectCommonTemplateError = (state: RootState): string | null =>
    selectContractLayout(state) === 'common' ? (commonTemplateCheckOf(state)?.error ?? null) : null;

/**
 * Предупреждение к одному договору, когда вместе с вариантами не загрузился и
 * режим сделки: продаются ли варианты вместе, неизвестно, и решает менеджер.
 * Режим известен — «все варианты» останавливает contractGenerateBlocker.
 */
export const selectVariantsUnknownNote = (state: Pick<RootState, 'complectVariant'>): string | null =>
    state.complectVariant.status === 'error' && selectIsSaleModeUnknown(state) ? VARIANTS_UNKNOWN_NOTE : null;
