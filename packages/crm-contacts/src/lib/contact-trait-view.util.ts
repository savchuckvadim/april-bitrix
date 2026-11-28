import type {
    ContactTraitField,
    CrmContact,
    ScaleDirection,
} from '../model';
import type { ContactTraitCode } from './contact-trait-codes';

/**
 * Как показывать признак контакта. Данные отдельно от вёрстки.
 *
 * Правила шкал перенесены из event-sales (`features/PbxContact/lib/contact-field-view.ts`)
 * без изменения поведения.
 */

/**
 * Короткое имя признака: с портала они приходят с префиксом отдела
 * («ОРК Принятие решений»), который в карточке контакта не несёт смысла и
 * съедает ширину. Режем только в отображении: на портале имя остаётся прежним.
 */
export const shortFieldName = (name: string): string =>
    name.replace(/^\s*(ОРК|ОП)\s+/i, '').trim() || name;

/**
 * Куда «хорошо» по шкале признака.
 *
 * Признаки разные по смыслу: у «Принятия решений» рост хороший, у «Контакта с
 * Гарантом» рост плохой, а у «Частоты звонков» оценки нет. Красить их одной
 * рампой значит врать: зелёный хвост у плохого признака читался бы как
 * достижение.
 */
export const CONTACT_SCALE_DIRECTION: Record<ContactTraitCode, ScaleDirection> = {
    /** Ничего не решает → Спросят совета → … → ЛПР. */
    ork_is_lpr: 'up',
    /** Свободен → ЧОК/НОК/ОК → Чужой КУП… → Свой КГУ РП. */
    op_client_status: 'up',
    /** Неудовлетворены → Частично → Почти → Удовлетворены. */
    ork_needs: 'up',
    /** Не трогать → … → Неделя: чем чаще пускают звонить, тем теплее. */
    ork_call_frequency: 'up',
    /** Фанат конкурента → … → Противник конкурента: для нас рост хороший. */
    ork_contact_concurent: 'up',
    /** Фанат Гаранта → … → Противник Гаранта: рост плохой, хвост красный. */
    ork_contact_garant: 'down',
    /** Да → Нет: «Нет» стоит вторым, поэтому рост здесь плохой. */
    ork_is_most_user: 'down',
    /** Одно значение «Пользователь»: это метка, шкалы нет. */
    contact_client_status: 'neutral',
    /** Да → Нет: «Нет» стоит вторым, поэтому рост здесь плохой. */
    ork_chk_garant: 'down',
};

/**
 * Три признака, по которым контакт читают мельком: кто он (ЛПР или нет) и на
 * чьей он стороне (отношение к Гаранту и к конкуренту). Остальное живёт в
 * развёрнутой карточке. Порядок значимый.
 */
export const KEY_CONTACT_TRAIT_CODES: readonly string[] = [
    'ork_is_lpr',
    'ork_contact_garant',
    'ork_contact_concurent',
];

/** Ключевые признаки в порядке `KEY_CONTACT_TRAIT_CODES`; чего нет, пропускаем. */
export const keyTraitFields = (
    fields: readonly ContactTraitField[],
): ContactTraitField[] =>
    KEY_CONTACT_TRAIT_CODES.map(code =>
        fields.find(field => field.code === code),
    ).filter((field): field is ContactTraitField => Boolean(field));

/** Рост хорошо: приглушённый, внимание, успех. */
const RAMP_UP = ['var(--muted-foreground)', 'var(--warning)', 'var(--success)'];
/** Рост плохо: та же шкала, но хвост красный. */
const RAMP_DOWN = [
    'var(--muted-foreground)',
    'var(--warning)',
    'var(--destructive)',
];
/** Оценки нет: только позиция, нейтральным цветом темы. */
const RAMP_NEUTRAL = ['var(--muted-foreground)', 'var(--primary)'];

export const traitDirection = (code: string): ScaleDirection =>
    CONTACT_SCALE_DIRECTION[code as ContactTraitCode] ?? 'neutral';

/** Рампа шкалы признака по направлению его кода. */
export const traitRamp = (code: string): string[] => {
    const direction = traitDirection(code);
    if (direction === 'up') return RAMP_UP;
    if (direction === 'down') return RAMP_DOWN;
    return RAMP_NEUTRAL;
};

/** Индекс выбранного значения в списке признака; -1 — не заполнено. */
export const currentOptionIndex = (
    field: ContactTraitField,
    traits: CrmContact['traits'],
): number => {
    const code = traits[field.code];
    return code ? field.options.findIndex(option => option.code === code) : -1;
};

/** Название выбранного значения; не заполнено — null. */
export const currentOptionName = (
    field: ContactTraitField,
    traits: CrmContact['traits'],
): string | null => {
    const index = currentOptionIndex(field, traits);
    return index >= 0 ? (field.options[index]?.name ?? null) : null;
};

/** Сколько признаков заполнено: подпись «4 из 9». */
export const traitsProgress = (
    contact: Pick<CrmContact, 'traits'>,
    fields: readonly ContactTraitField[],
): { filled: number; total: number } => ({
    filled: fields.filter(field => currentOptionIndex(field, contact.traits) >= 0)
        .length,
    total: fields.length,
});
