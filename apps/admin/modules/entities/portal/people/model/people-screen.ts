import type { Person, PersonStatus } from './people';

/** Отбор на экране: статус человека или все. */
export type PeopleStatusFilter = 'all' | PersonStatus;

export interface PeopleFilter {
    /** Кусок ФИО или почты. */
    query: string;
    status: PeopleStatusFilter;
}

/** Что можно сделать с человеком из его строки. */
export type PersonAction =
    | 'enroll'
    | 'restore'
    | 'approve'
    | 'reject'
    | 'link'
    | 'relink'
    | 'telegram'
    | 'confirmLetter'
    | 'passwordLetter'
    | 'revoke'
    | 'clearLists';

/** Действия, которые сначала переспрашивают. */
export type ConfirmAction =
    | Extract<PersonAction, 'reject' | 'revoke' | 'clearLists'>
    /** Выбрали роль «владелец»: права уйдут от прежнего. */
    | 'makeOwner'
    /** Вопрос после снятия доступа: убрать ли и из рассылок. */
    | 'clearAfterRevoke';

/** Поля формы «Завести» одного человека. */
export interface EnrollDraft {
    key: string;
    /** Как подписать человека в списке; в запрос не уходит. */
    name: string;
    bitrixUserId: string | null;
    email: string;
    firstName: string;
    lastName: string;
}

/** Выпущенная ссылка, готовая к показу. */
export interface IssuedLinkView {
    title: string;
    note: string;
    /** Письмо не ушло — ссылку надо передать самому. */
    isWarning: boolean;
    /** Ссылка или команда боту — то, что копируют. */
    value: string;
    /** До какого времени годится; null — время не разобрали. */
    expires: string | null;
}

/** Итог по одному человеку: заведён или почему нет. */
export interface EnrollOutcome {
    key: string;
    name: string;
    email: string;
    ok: boolean;
    text: string;
    link: IssuedLinkView | null;
}

/** Открытое окно экрана «Сотрудники». */
export type PeopleDialog =
    | { kind: 'enroll'; person: Person }
    | { kind: 'enrollBatch'; people: Person[] }
    | { kind: 'results'; outcomes: EnrollOutcome[] }
    | { kind: 'employee'; person: Person }
    | { kind: 'confirm'; action: ConfirmAction; person: Person }
    | { kind: 'issued'; name: string; link: IssuedLinkView };
