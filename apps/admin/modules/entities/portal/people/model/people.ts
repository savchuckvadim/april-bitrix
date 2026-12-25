import type {
    CabinetPasswordLink,
    CabinetRole,
} from '@/modules/entities/portal/cabinet/model';

/**
 * Сотрудники портала (бэк: `admin/cabinet/portals/:portalId/people`).
 * Формы описаны руками по договору этапа 4: ручки ещё не прогнаны через
 * orval, как и остальной «Кабинет».
 */

/** Роль, которую можно назначить; владелец — отдельно, передачей прав. */
export type AssignableRole = Exclude<CabinetRole, 'owner' | 'pending'>;

/** Не заведён / заявка / заведён / доступ снят. */
export type PersonStatus = 'none' | 'request' | 'active' | 'revoked';

/** Принадлежность (ОП, ОС, ТМЦ) или рассылка. */
export type PeopleListKind = 'part' | 'subscription';

export type PeopleListCode =
    | 'part_op'
    | 'part_os'
    | 'part_tmc'
    | 'owner_report'
    | 'calls_rop'
    | 'calls_digest_all'
    | 'deal_audit'
    | 'period_digest';

export interface PeopleList {
    code: PeopleListCode;
    kind: PeopleListKind;
    title: string;
    description: string;
}

/** Сотрудник Битрикс24. */
export interface PersonEmployee {
    /** «Фамилия Имя» из профиля. */
    name: string;
    position: string | null;
    departments: string[];
    email: string | null;
}

/** Наша учётка на этом портале. */
export interface PersonMember {
    /** ID членства — адрес действий. */
    id: string;
    email: string | null;
    firstName: string;
    lastName: string;
    role: CabinetRole;
    revoked: boolean;
    hasPassword: boolean;
    emailVerified: boolean;
}

export interface PersonTelegram {
    bindingId: string;
    username: string | null;
    displayName: string | null;
}

/** Человек на портале: сотрудник, учётка и списки, сведённые в одну строку. */
export interface Person {
    /** Ключ строки. */
    key: string;
    bitrixUserId: string | null;
    /** null — в Битрикс24 не найден или уволен. */
    employee: PersonEmployee | null;
    /** null — учётки нет. */
    member: PersonMember | null;
    telegram: PersonTelegram[];
    lists: PeopleListCode[];
    status: PersonStatus;
}

export interface PeopleResponse {
    people: Person[];
    lists: PeopleList[];
    /** Битрикс24 не ответил: в `people` только учётки и люди из списков. */
    employeesError: string | null;
}

/** Что отправить человеку, когда его заводят. */
export type EnrollLetter = 'password' | 'confirm' | 'none';

export interface EnrollPerson {
    bitrixUserId?: string;
    email: string;
    firstName: string;
    lastName: string;
    role?: AssignableRole;
}

export interface EnrollPayload {
    people: EnrollPerson[];
    letter: EnrollLetter;
}

/** Ссылка на пароль или для подтверждения почты. */
export type IssuedLink = CabinetPasswordLink;

export interface EnrollResult {
    email: string;
    ok: boolean;
    error: string | null;
    person: Person | null;
    link: IssuedLink | null;
}

export interface EnrollResponse {
    results: EnrollResult[];
}

export interface UpdatePersonPayload {
    /** owner — передача прав: прежний владелец станет сотрудником. */
    role?: AssignableRole | 'owner';
    /** null — убрать связь с сотрудником Битрикс24. */
    bitrixUserId?: string | null;
}

/** Какие списки поменять: true — добавить человека, false — убрать. */
export type ListsPatch = Partial<Record<PeopleListCode, boolean>>;

export interface UpdateListsPayload {
    bitrixUserId: string;
    lists: ListsPatch;
}

/** Чья ссылка: по учётке или по сотруднику — что-то одно. */
export type TelegramLinkPayload =
    | { membershipId: string }
    | { bitrixUserId: string };

export interface TelegramLink {
    /** null — имя бота не настроено, есть только код. */
    url: string | null;
    code: string;
    expiresAt: string;
    botUsername: string | null;
}
