import type { Tone } from '@workspace/april-ui/tones';
import type { ContactOrigin, ContactTraitField } from '../model';
import {
    EMAIL_TYPE_OPTIONS,
    PHONE_TYPE_OPTIONS,
    type MultiValueKind,
} from './multi-value.util';
import { normalizePhone } from './contact-validate.util';

/** Как показывать источник контакта. */
export interface ContactOriginView {
    label: string;
    tone: Tone;
    hint: string;
}

export const CONTACT_ORIGIN_VIEW: Record<ContactOrigin, ContactOriginView> = {
    deal: {
        label: 'Сделка',
        tone: 'info',
        hint: 'Контакт привязан к сделке',
    },
    company: {
        label: 'Компания',
        tone: 'accent',
        hint: 'Контакт привязан к компании клиента, в сделку не добавлен',
    },
    both: {
        label: 'Сделка и компания',
        tone: 'success',
        hint: 'Контакт есть и в сделке, и в компании',
    },
};

/** Ссылка `tel:` для номера: без разделителей, чтобы набиралось с телефона. */
export const phoneHref = (value: string): string =>
    `tel:${normalizePhone(value.trim())}`;

export const emailHref = (value: string): string => `mailto:${value.trim()}`;

/** Подпись подтипа мультиполя; неизвестный подтип показывается как есть. */
export const multiTypeLabel = (kind: MultiValueKind, type: string): string => {
    const options = kind === 'phone' ? PHONE_TYPE_OPTIONS : EMAIL_TYPE_OPTIONS;
    return options.find(option => option.value === type)?.label ?? type;
};

/**
 * Селект признака: пустое значение Radix Select занять не может, поэтому
 * «не задано» это служебная строка.
 */
export const TRAIT_NONE_VALUE = '__none__';

export interface TraitSelectOption {
    value: string;
    label: string;
}

/** Варианты селекта признака: «Не задано» и значения портала. */
export const traitSelectOptions = (
    field: ContactTraitField,
): TraitSelectOption[] => [
    { value: TRAIT_NONE_VALUE, label: 'Не задано' },
    ...field.options.map(option => ({
        value: option.code,
        label: option.name,
    })),
];

/** Код значения → значение селекта и обратно. */
export const traitToSelectValue = (code: string | undefined): string =>
    code ? code : TRAIT_NONE_VALUE;

export const selectValueToTrait = (value: string): string =>
    value === TRAIT_NONE_VALUE ? '' : value;

/** «+N», если в мультиполе больше одной записи: остальные правятся в форме. */
export const extraCountLabel = (count: number): string | null =>
    count > 1 ? `+${count - 1}` : null;
