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

/** Тип клиента, который уже задан: код и где он записан. */
export interface RqFromInnCurrentType {
    code: string;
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
 * Заданный тип клиента: компания (её правит шапка), без неё сделка. Тип из
 * сделки переводится в код пункта по типу реквизита.
 */
export const resolveRqFromInnCurrentType = (input: {
    companyCode: string | null;
    dealCode: string | null;
}): RqFromInnCurrentType | null => {
    if (input.companyCode) return { code: input.companyCode, source: 'company' };
    if (input.dealCode) return { code: input.dealCode, source: 'deal' };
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

/** Код пункта по найденной записи: организация — коммерческие, ИП — ИП. */
export const partyClientTypeCode = (party: RqLookupParty): string =>
    isIndividualParty(party) ? 'ip' : 'commerc';

/**
 * Какой тип выбрать при открытии окна. Найдена запись: заданный тип, если он
 * с ней сходится, иначе тип по реестру (организация — коммерческие, ИП — ИП;
 * такого пункта на портале нет — первый подходящий). Ничего не найдено:
 * заданный тип, если он подходит к ИНН. Иначе null: тип выберет менеджер.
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
        const byParty = options.find(option => option.code === partyClientTypeCode(party));
        if (byParty) return byParty.code;
        return options.find(option => isRqTypeMatchParty(option.rqType, party))?.code ?? null;
    }
    return currentOption && isRqTypeFitInn(currentOption.rqType, inn) ? currentOption.code : null;
};

/**
 * Пометка «тип клиента расходится с реестром»: «В компании указан «ИП», по
 * ИНН это организация». Записи нет, тип не задан или сходится — null.
 */
export const typeMismatchNote = (input: {
    options: readonly RqFromInnTypeOption[];
    party: RqLookupParty | null;
    current: RqFromInnCurrentType | null;
}): string | null => {
    const { options, party, current } = input;
    if (!party || !current) return null;
    const rqType = getRqTypeByClientTypeCode(current.code);
    if (rqType && isRqTypeMatchParty(rqType, party)) return null;
    const name = options.find(option => option.code === current.code)?.label ?? current.code;
    const where = current.source === 'deal' ? 'В сделке' : 'В компании';
    return `${where} указан «${name}», по ИНН это ${partyKindName(party)}.`;
};
