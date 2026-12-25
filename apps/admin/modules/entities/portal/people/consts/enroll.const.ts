import type { EnrollLetter } from '../model';

/** Больше людей за один запрос сервер не принимает. */
export const ENROLL_BATCH_LIMIT = 50;

/** Варианты письма по порядку. */
export const ENROLL_LETTERS: readonly EnrollLetter[] = [
    'password',
    'confirm',
    'none',
];

export const ENROLL_LETTER_TITLE: Record<EnrollLetter, string> = {
    password: 'письмо со ссылкой на пароль',
    confirm: 'только подтвердить почту',
    none: 'ничего не отправлять',
};

export const ENROLL_LETTER_HINT: Record<EnrollLetter, string> = {
    password:
        'Человек задаст пароль по ссылке из письма и войдёт на сайт кабинета.',
    confirm:
        'Человек подтвердит почту. Пароль можно отправить потом — действием в его строке.',
    none: 'Письма не будет: доступ есть, ссылку отправите сами или позже.',
};

/** Форма «Завести» — для одного и для нескольких. */
export const ENROLL_TEXT = {
    title: 'Завести сотрудника',
    restoreTitle: 'Вернуть доступ',
    restoreHint:
        'Оставьте прежнюю почту: по ней найдётся та же учётка вместе с паролем.',
    batchTitle: (count: number): string => `Завести выбранных: ${count}`,
    batchHint:
        'Роль и письмо — одни на всех. У кого почты нет, впишите её или уберите человека из списка.',
    batchButton: (count: number): string => `Завести выбранных (${count})`,
    limit: `За один раз — до ${ENROLL_BATCH_LIMIT} человек.`,
    selectAll: 'Отметить всех, кого можно завести',
    email: 'Почта',
    lastName: 'Фамилия',
    firstName: 'Имя',
    role: 'Роль',
    letter: 'Что отправить',
    remove: (name: string): string => `Убрать из списка: ${name}`,
    emailOf: (name: string): string => `Почта: ${name}`,
    submit: 'Завести',
    restore: 'Вернуть доступ',
    submitting: 'Заводим…',
    cancel: 'Отмена',
    noEmail: 'Впишите почту',
    badEmail: 'Проверьте почту: адрес с ошибкой',
    noLastName: 'Впишите фамилию',
    noFirstName: 'Впишите имя',
    noFullName: 'Нет имени или фамилии — уберите и заведите отдельно',
    duplicateEmail: 'Такая почта уже есть у другого в этом списке',
} as const;

/** Итог «Завести». */
export const ENROLL_RESULT_TEXT = {
    title: 'Итог',
    summary: (done: number, total: number): string =>
        `Заведено: ${done} из ${total}`,
    done: 'заведён',
    failed: 'не заведён',
    unknownError: 'Причину сервер не назвал. Проверьте почту и повторите.',
    noAnswer: 'Сервер не ответил по этому человеку. Обновите список и проверьте.',
    close: 'Закрыть',
    hasPassword: 'Ссылка на пароль не нужна: пароль у учётки уже есть.',
    emailVerified: 'Письмо не понадобилось: почта уже подтверждена.',
    notRequested: 'Письмо не отправляли.',
    noLink: 'Ссылку сервер не выпустил — отправьте письмо действием в строке человека.',
} as const;

/** Заголовок ссылки по тому, какое письмо выбрали. */
export const ISSUED_LINK_TITLE: Record<EnrollLetter, string> = {
    password: 'Ссылка для пароля',
    confirm: 'Ссылка для подтверждения почты',
    none: 'Ссылка для входа в кабинет',
};

/** Выпущенная ссылка: пароль, подтверждение почты, Telegram. */
export const ISSUED_LINK_TEXT = {
    sent: 'Письмо со ссылкой отправлено.',
    notSent:
        'Письмо не ушло. Передайте ссылку человеку сами — лично, не в общий чат.',
    notRequested:
        'Письмо не отправляли. Если нужно, передайте ссылку сами — лично, не в общий чат.',
    telegramTitle: 'Ссылка для Telegram',
    telegramCodeTitle: 'Команда для Telegram',
    telegramNote:
        'Человек открывает ссылку и нажимает «Запустить» — Telegram привяжется к нему. Прежняя ссылка больше не работает.',
    telegramCodeNote:
        'Имя бота не настроено на сервере, поэтому вместо ссылки — команда. Человек отправляет её боту April в Telegram.',
    expires: (until: string): string => `Действует до ${until}`,
    copy: 'Скопировать',
    copied: 'Скопировано',
    copyFailed: 'Не удалось скопировать. Выделите текст и скопируйте вручную.',
    close: 'Закрыть',
} as const;
