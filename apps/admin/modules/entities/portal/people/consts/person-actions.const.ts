import type { ConfirmAction, PersonAction } from '../model';

/** Кнопки и пункты меню строки. */
export const PERSON_ACTION_TITLE: Record<PersonAction, string> = {
    enroll: 'Завести',
    restore: 'Вернуть доступ',
    approve: 'Принять',
    reject: 'Отклонить',
    link: 'Связать с сотрудником Битрикс24',
    relink: 'Изменить связь с сотрудником Битрикс24',
    telegram: 'Ссылка для Telegram',
    confirmLetter: 'Письмо для подтверждения почты',
    passwordLetter: 'Письмо со ссылкой на пароль',
    revoke: 'Снять доступ',
    clearLists: 'Убрать из всех списков',
};

/** Что сказать, когда действие удалось. */
export const PERSON_DONE_TEXT = {
    approved: 'Заявка принята',
    rejected: 'Заявка отклонена',
    revoked: 'Доступ снят',
    roleChanged: 'Роль изменена',
    ownerChanged: 'Права владельца переданы',
    employeeChanged: 'Связь с сотрудником сохранена',
    listsCleared: 'Человек убран из списков',
} as const;

interface ConfirmText {
    title: string;
    /** Имя человека и названия его списков через запятую. */
    description: (name: string, lists: string) => string;
    confirm: string;
    cancel: string;
}

const CANCEL = 'Отмена';

/** Окна подтверждения. */
export const PERSON_CONFIRM_TEXT: Record<ConfirmAction, ConfirmText> = {
    reject: {
        title: 'Отклонить заявку?',
        description: name =>
            `${name} не получит доступ к кабинету портала. Завести человека можно и позже.`,
        confirm: 'Отклонить',
        cancel: CANCEL,
    },
    makeOwner: {
        title: 'Передать права владельца?',
        description: name =>
            `Права владельца перейдут к «${name}», прежний владелец станет сотрудником.`,
        confirm: 'Передать права',
        cancel: CANCEL,
    },
    revoke: {
        title: 'Снять доступ?',
        description: name =>
            `${name} больше не откроет кабинет портала. Вернуть доступ можно здесь же.`,
        confirm: 'Снять доступ',
        cancel: CANCEL,
    },
    clearLists: {
        title: 'Убрать из всех списков?',
        description: (name, lists) => `${name} сейчас в списках: ${lists}.`,
        confirm: 'Убрать',
        cancel: CANCEL,
    },
    clearAfterRevoke: {
        title: 'Убрать и из рассылок?',
        description: (name, lists) =>
            `Доступ снят, но отчёты приходят внутри Битрикс24 и без доступа к кабинету. ${name} сейчас в списках: ${lists}.`,
        confirm: 'Убрать из списков',
        cancel: 'Оставить',
    },
};

/** Окно связи учётки с сотрудником. */
export const EMPLOYEE_DIALOG_TEXT = {
    title: 'Связь с сотрудником Битрикс24',
    description: (name: string): string =>
        `Кто в Битрикс24 работает под учёткой «${name}». Без связи нельзя выбрать принадлежность и рассылки.`,
    label: 'Сотрудник',
    removeHint: 'Чтобы убрать связь, выберите «Никто».',
    save: 'Сохранить',
    saving: 'Сохраняем…',
    cancel: 'Отмена',
} as const;
