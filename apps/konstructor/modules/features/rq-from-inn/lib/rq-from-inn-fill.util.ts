import type { RqLookupParty } from '@/modules/entities/bx-rq/model/dto';
import { RQ_ITEM_CODE, type RQ_TYPE, type RqItem } from '@/modules/entities/bx-rq/model/types';
import { codesToBlur, planPartyFill, type RqFieldValues } from '@/modules/entities/bx-rq/lib/rq-lookup.util';
import { digitsOf } from '@/modules/shared/lib/inn-validate.util';
import { isPersonRqType } from './rq-from-inn-type.util';

export interface RqFromInnFillInput {
    /** ИНН компании. */
    inn: string;
    /** Найденная запись реестра; не нашлась — null. */
    party: RqLookupParty | null;
    rqType: RQ_TYPE;
    /** Поля черновика нового реквизита (пресет типа). */
    fields: readonly RqItem[];
    /** Поля юридического адреса черновика; адреса нет — null. */
    addressFields: readonly RqItem[] | null;
}

/** Что записать в черновик нового реквизита. */
export interface RqFromInnFill {
    /** Значения основных полей по коду, ИНН всегда. */
    values: RqFieldValues;
    /** Поля, после записи которых пересчитываются падежи и ФИО, как после ручного ввода. */
    blur: string[];
    /** Юридический адрес по кодам полей адреса; писать нечего — null. */
    address: RqFieldValues | null;
}

/**
 * Значения нового реквизита по ИНН компании и найденной записи: тот же разбор,
 * что у «Заполнить по ИНН» в окне (`planPartyFill`), на пустом черновике. О
 * физлице реестр данных не даёт: у реквизита человека только ИНН, остальное
 * менеджер вводит в окне правки.
 */
export const buildRqFromInnFill = (input: RqFromInnFillInput): RqFromInnFill => {
    const inn = digitsOf(input.inn);
    if (!input.party || isPersonRqType(input.rqType)) {
        return { values: { [RQ_ITEM_CODE.INN]: inn }, blur: [], address: null };
    }
    const plan = planPartyFill(
        input.party,
        input.rqType,
        input.fields,
        { [RQ_ITEM_CODE.INN]: inn },
        input.addressFields,
    );
    return {
        values: { ...plan.fill, [RQ_ITEM_CODE.INN]: inn },
        blur: codesToBlur(Object.keys(plan.fill)),
        address: plan.address.kind === 'fill' ? plan.address.values : null,
    };
};
