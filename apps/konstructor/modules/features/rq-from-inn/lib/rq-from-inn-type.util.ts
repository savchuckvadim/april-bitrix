// прямые пути, мимо баррелей с UI: утилиты читают тесты в node
import type { RqLookupParty } from '@/modules/entities/bx-rq/model/dto';
import { RQ_TYPE } from '@/modules/entities/bx-rq/model/types';
import { isIndividualParty } from '@/modules/entities/bx-rq/lib/rq-lookup.util';
import { getRqTypeByClientTypeCode } from '@/modules/entities/deal/lib/utils/get-deal-client-type.util';
import { digitsOf } from '@/modules/shared/lib/inn-validate.util';

/** Вариант типа клиента в окне: пункт поля компании и пресет реквизита за ним. */
export interface RqFromInnTypeOption {
    /** Код значения `op_client_type`, как у чипа в шапке. */
    code: string;
    /** Подпись пункта на портале, как у чипа в шапке. */
    label: string;
    rqType: RQ_TYPE;
}

/** Выбранный пункт поля «Тип клиента»: код `op_client_type` и подпись на портале. */
export interface ClientTypeChoice {
    code: string;
    name: string;
}

/** Тип клиента, который уже задан: пункт поля и где он записан. */
export interface RqFromInnCurrentType extends ClientTypeChoice {
    source: 'company' | 'deal';
}

/**
 * Варианты окна: пункты поля «Тип клиента» компании (те же, что у чипа в
 * шапке). Пункт без пресета реквизитов пропускается: реквизит по нему не создать.
 */
export const buildRqFromInnTypeOptions = (
    items: ReadonlyArray<{ code: string; name: string }> | null | undefined,
): RqFromInnTypeOption[] =>
    (items ?? []).flatMap(item => {
        const rqType = getRqTypeByClientTypeCode(item.code);
        return rqType ? [{ code: item.code, label: item.name, rqType }] : [];
    });

/**
 * Заданный тип клиента: пункт поля компании (её правит шапка), без него пункт
 * поля сделки. Коды пунктов на всех порталах одни и те же, поэтому код из
 * сделки сравнивается с вариантами компании как есть.
 */
export const resolveRqFromInnCurrentType = (input: {
    company: ClientTypeChoice | null;
    deal: ClientTypeChoice | null;
}): RqFromInnCurrentType | null => {
    if (input.company) return { ...input.company, source: 'company' };
    if (input.deal) return { ...input.deal, source: 'deal' };
    return null;
};

/** Реквизит человека: о физлице реестр ничего не отдаёт. */
export const isPersonRqType = (rqType: RQ_TYPE): boolean => rqType === RQ_TYPE.FIZ;

const ORGANIZATION_TYPES: readonly RQ_TYPE[] = [RQ_TYPE.ORGANIZATION, RQ_TYPE.BUDGET];
const PERSON_TYPES: readonly RQ_TYPE[] = [RQ_TYPE.IP, RQ_TYPE.FIZ];

/**
 * Подходит ли тип к ИНН по числу цифр: 10 бывает только у организации, 12 у ИП
 * и физлица. ИНН другой длины ничего не ограничивает: его исправят в окне
 * реквизита.
 */
export const isRqTypeFitInn = (rqType: RQ_TYPE, inn: string): boolean => {
    const length = digitsOf(inn).length;
    if (length === 10) return ORGANIZATION_TYPES.includes(rqType);
    if (length === 12) return PERSON_TYPES.includes(rqType);
    return true;
};

/** Подсказка к недоступным вариантам: каким типам подходит ИНН этой длины. */
export const innTypeHint = (inn: string): string | null => {
    const length = digitsOf(inn).length;
    if (length === 10) return 'ИНН из 10 цифр бывает только у организации.';
    if (length === 12) return 'ИНН из 12 цифр бывает у ИП и физлица.';
    return null;
};

/** Тип найденной записи сходится с типом клиента: организация — коммерческие или бюджетники, ИП — ИП. */
export const isRqTypeMatchParty = (rqType: RQ_TYPE, party: RqLookupParty): boolean =>
    isIndividualParty(party) ? rqType === RQ_TYPE.IP : ORGANIZATION_TYPES.includes(rqType);

/** Кто это по данным реестра, для пометки о расхождении. */
export const partyKindName = (party: RqLookupParty): string =>
    isIndividualParty(party) ? 'ИП' : 'организация';

/**
 * Какой тип выбрать при открытии окна. Найдена запись: заданный тип, если он
 * с ней сходится. Иначе ИП предвыбирается по реестру, организация нет: она
 * бывает коммерческой и бюджетной (как `AMBIGUOUS_RQ_TYPES` у автоопределения),
 * и ошибка меняет договор и шаблон счёта, поэтому выбирает менеджер. Ничего не
 * найдено: заданный тип, если он подходит к ИНН. Иначе null, кнопка неактивна.
 */
export const pickInitialTypeCode = (input: {
    options: readonly RqFromInnTypeOption[];
    party: RqLookupParty | null;
    current: RqFromInnCurrentType | null;
    inn: string;
}): string | null => {
    const { options, party, current, inn } = input;
    const currentOption = current ? options.find(option => option.code === current.code) : undefined;

    if (party) {
        if (currentOption && isRqTypeMatchParty(currentOption.rqType, party)) return currentOption.code;
        if (!isIndividualParty(party)) return null;
        return options.find(option => option.rqType === RQ_TYPE.IP)?.code ?? null;
    }
    return currentOption && isRqTypeFitInn(currentOption.rqType, inn) ? currentOption.code : null;
};

/**
 * Пометка «тип клиента расходится с реестром»: «В компании указан «ИП», по
 * ИНН это организация». Подпись — название пункта на портале, даже у пункта
 * без пресета. Записи нет, тип не задан или сходится — null.
 */
export const typeMismatchNote = (input: {
    party: RqLookupParty | null;
    current: RqFromInnCurrentType | null;
}): string | null => {
    const { party, current } = input;
    if (!party || !current) return null;
    const rqType = getRqTypeByClientTypeCode(current.code);
    if (rqType && isRqTypeMatchParty(rqType, party)) return null;
    const where = current.source === 'deal' ? 'В сделке' : 'В компании';
    return `${where} указан «${current.name}», по ИНН это ${partyKindName(party)}.`;
};
