/**
 * Клиентские тексты кабинета: по-русски, без кодов и жаргона. Подписи ролей —
 * рядом с самими ролями, в `@workspace/bitrix`.
 */
export const PART_TITLE: Record<string, string> = {
    sales: 'Отдел продаж',
    service: 'Отдел сервиса',
};

export const SUPPORT_EMAIL = 'april-app@mail.ru';

export const SITE_LOGIN_URL = 'https://bitrix.april-app.ru/auth/login';

/** Пароль: те же требования, что на сервере. */
export function passwordProblem(password: string): string | null {
    if (password.length < 8) return 'Пароль — не короче 8 символов';
    if (password.length > 72) return 'Пароль — не длиннее 72 символов';
    if (!/\d/.test(password) || !/[^\d\s]/.test(password)) {
        return 'Нужна хотя бы одна цифра и одна буква';
    }
    return null;
}

export function formatDateTime(iso: string): string {
    return new Date(iso).toLocaleString('ru-RU', {
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit',
    });
}

/** Новый пароль: по ссылке из письма и в кабинете. */
export const PASSWORD_TEXT = {
    password: 'Пароль',
    newPassword: 'Новый пароль',
    repeat: 'Повторите пароль',
    rules: 'Не короче 8 символов, хотя бы одна цифра и одна буква.',
    generate: 'Сгенерировать пароль',
    generated: 'Ваш новый пароль — сохраните его',
    save: 'Сохранить пароль',
    saving: 'Сохраняем…',
    savedTitle: 'Пароль сохранён',
    saved: 'Теперь можно войти в кабинет с сайта.',
    login: 'Войти',
    blockTitle: 'Пароль',
    blockDescription:
        'Для входа в кабинет с сайта. В Битрикс24 пароль не нужен.',
    change: 'Сменить пароль',
    current: 'Текущий пароль',
    forgot: 'Не помню текущий пароль',
    cancel: 'Отмена',
    changed: 'Пароль сменён. На других устройствах потребуется войти заново.',
} as const;

/** Страница подтверждения почты по ссылке из письма. */
export const CONFIRM_EMAIL_TEXT = {
    loadingTitle: 'Почта',
    readyTitle: 'Подтверждение почты',
    ready: (email: string | null): string =>
        email ? `Подтвердите почту ${email}` : 'Подтвердите свою почту',
    confirm: 'Подтвердить',
    confirming: 'Подтверждаем…',
    confirmFailed:
        'Не получилось подтвердить почту. Проверьте интернет и нажмите «Подтвердить» ещё раз.',
    confirmedTitle: 'Почта подтверждена',
    confirmed:
        'Спасибо! Осталось войти в кабинет. Пароля ещё нет — нажмите «Забыли пароль?» на странице входа.',
    login: 'Войти в кабинет',
    invalidTitle: 'Ссылка не действует',
    invalid:
        'Ссылка устарела или уже использована — попросите новую у того, кто вас пригласил.',
    failedTitle: 'Не удалось проверить ссылку',
    failed: 'Проверьте интернет и попробуйте ещё раз.',
    retry: 'Проверить ещё раз',
} as const;

/** Блок «Ключи портала» (владелец кабинета). */
export const PORTAL_KEYS_TEXT = {
    title: 'Ключи портала',
    webhookLabel: 'Входящий вебхук Битрикс24',
    webhookHint:
        'Битрикс24 → «Разработчикам» → «Готовые сценарии» → «Другое» → «Входящий вебхук». Вставьте адрес целиком: https://ваш-портал.bitrix24.ru/rest/1/…/',
    vibeLabel: 'Ключ VibeCode',
    save: 'Сохранить',
    saving: 'Сохраняем…',
    notSet: 'не задан',
    set: 'задан',
} as const;
