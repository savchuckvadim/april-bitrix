/**
 * Признаки контакта: девять pbx-полей портала, по которым менеджер читает
 * человека (кто решает, чей он, как часто пускает звонить).
 *
 * Порядок значимый: так признаки идут в форме и в таблице.
 */
export const CONTACT_TRAIT_CODES = [
    'ork_is_lpr',
    'contact_client_status',
    'ork_is_most_user',
    'op_client_status',
    'ork_contact_garant',
    'ork_contact_concurent',
    'ork_needs',
    'ork_call_frequency',
    'ork_chk_garant',
] as const;

export type ContactTraitCode = (typeof CONTACT_TRAIT_CODES)[number];

export const isContactTraitCode = (value: string): value is ContactTraitCode =>
    (CONTACT_TRAIT_CODES as readonly string[]).includes(value);

/** Типы поля Битрикса, значение которого выбирают из списка. */
export const TRAIT_SELECTABLE_TYPES: readonly string[] = [
    'enumeration',
    'select',
];
