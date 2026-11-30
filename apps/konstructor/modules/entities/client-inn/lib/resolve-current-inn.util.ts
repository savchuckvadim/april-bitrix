import { digitsOf } from '@/modules/shared/lib/inn-validate.util';

export type CurrentInnSource = 'requisite' | 'company';

export interface CurrentInnInput {
    /** ИНН текущего сохранённого реквизита; нет реквизита или ИНН пуст — null. */
    requisiteInn: string | null;
    /** `op_inn` компании; пусто — null. */
    companyInn: string | null;
    /** ИНН остальных сохранённых реквизитов компании, любого типа клиента. */
    otherRequisiteInns?: readonly string[];
    /** ИНН есть куда записать: у клиента есть компания, а у неё реквизиты. */
    canRecord: boolean;
}

export interface CurrentInn {
    /** undefined — ИНН записать некуда (компании нет); null — не заполнен. */
    value: string | null | undefined;
    source: CurrentInnSource | null;
}

const clean = (raw: string | null): string => (raw ?? '').trim();

/**
 * ИНН принадлежит другому сохранённому реквизиту компании. Текущим он быть не
 * может: сменили тип клиента на тот, где реквизитов ещё нет, и в компании
 * остался ИНН прежнего реквизита.
 */
export const isForeignInn = (
    inn: string | null | undefined,
    otherRequisiteInns: readonly string[] = [],
): boolean => {
    const digits = digitsOf(inn);
    return Boolean(digits) && otherRequisiteInns.some(other => digitsOf(other) === digits);
};

/**
 * Текущий ИНН клиента для шапки, поля «Кому» и выравнивания: ИНН текущего
 * реквизита ведёт, `op_inn` компании запасной. Запасной годится, пока он не
 * принадлежит другому реквизиту: у типа клиента без реквизитов ИНН чужого
 * реквизита текущим не считается. Единственное место, где это правило записано.
 */
export const resolveCurrentInn = (input: CurrentInnInput): CurrentInn => {
    const fromRequisite = clean(input.requisiteInn);
    if (fromRequisite) return { value: fromRequisite, source: 'requisite' };
    const fromCompany = clean(input.companyInn);
    if (fromCompany && !isForeignInn(fromCompany, input.otherRequisiteInns)) {
        return { value: fromCompany, source: 'company' };
    }
    return { value: input.canRecord ? null : undefined, source: null };
};
