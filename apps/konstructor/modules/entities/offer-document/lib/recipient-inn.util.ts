// прямой путь, мимо барреля: правило «чужого» ИНН записано в client-inn
import { isForeignInn } from '../../client-inn/lib/resolve-current-inn.util';

export interface RecipientInnInput {
    /** ИНН в поле «Кому». */
    recipientInn: string;
    /** ИНН текущего сохранённого реквизита; нет — null. */
    requisiteInn: string | null;
    /** Текущий ИНН клиента (он же в шапке) после действия. */
    currentInn: string | null;
    /** Текущий ИНН клиента до действия. */
    previousInn: string | null;
    /** ИНН текущего реквизита до действия; нет — null. */
    previousRequisiteInn?: string | null;
    /** Менеджер заменил ИНН в «Кому» сам. */
    manual?: boolean;
}

/**
 * Каким должен стать ИНН в «Кому» после действия; null — менять нечего.
 *
 * ИНН текущего реквизита ведёт: поле берёт его. Менеджер заменил ИНН сам —
 * замена держится, пока реквизит тот же; выбрали или сохранили реквизит с
 * другим ИНН — поле снова берёт ИНН реквизита. Реквизита с ИНН нет — поле идёт
 * за текущим ИНН клиента, пока тот меняется; то, что менеджер ввёл сам,
 * остаётся. Текущего ИНН не стало (сменили тип клиента на тот, где реквизитов
 * нет) — поле очищается, если показывало именно его.
 */
export const nextRecipientInn = (input: RecipientInnInput): string | null => {
    const { recipientInn, requisiteInn } = input;
    if (requisiteInn) {
        if (input.manual && requisiteInn === (input.previousRequisiteInn ?? null)) return null;
        return recipientInn === requisiteInn ? null : requisiteInn;
    }
    const current = input.currentInn ?? '';
    const previous = input.previousInn ?? '';
    if (current === previous) return null;
    if (current) return recipientInn === current ? null : current;
    return recipientInn && recipientInn === previous ? '' : null;
};

export interface InitialRecipientInnInput {
    /** Текущий ИНН клиента. */
    currentInn: string | null;
    /** `op_inn` сделки, без него компании: прежний источник поля. */
    storedInn: string;
    otherRequisiteInns: readonly string[];
}

/**
 * ИНН в «Кому» при первом входе на экран КП: текущий ИНН клиента, без него
 * записанный в сделке или компании, если он не остался от другого реквизита.
 */
export const initialRecipientInn = (input: InitialRecipientInnInput): string =>
    input.currentInn ||
    (isForeignInn(input.storedInn, input.otherRequisiteInns) ? '' : input.storedInn);
