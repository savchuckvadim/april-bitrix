import type { ApiErrorTexts } from '@/modules/entities/pbx/lib/api-error-text';
import type { MailSettingsSource } from '../model';

export const MAIL_API = '/api/admin/mail-settings';

export const MAIL_SETTINGS_KEY = ['mail-settings'] as const;

/** Порт с шифрованием сразу — подставляется, если порт не задан. */
export const MAIL_DEFAULT_PORT = 465;

export const MAIL_SOURCE_LABELS: Readonly<Record<MailSettingsSource, string>> = {
    admin: 'из админки',
    env: 'с сервера',
    none: 'не заданы',
};

export const MAIL_PAGE_TEXT = {
    title: 'Почта',
    intro: 'Исходящие письма: ссылки на пароль кабинета и коды подключения. Настройки из админки важнее настроек сервера и действуют в течение минуты, без выкладки.',
    loading: 'Загружаю настройки почты…',
    loadError: 'Не удалось загрузить настройки почты',
} as const;

export const MAIL_STATUS_TEXT = {
    title: 'Что действует сейчас',
    configured: 'настроена',
    notConfigured: 'не настроена',
    source: 'Откуда настройки',
    server: 'Сервер',
    login: 'Ящик',
    from: 'Отправитель',
    password: 'Пароль',
    passwordSet: 'сохранён',
    passwordNotSet: 'не задан',
    updatedAt: (at: string, by: string | null): string =>
        `Изменено ${new Date(at).toLocaleString('ru-RU')}${by ? `, ${by}` : ''}.`,
} as const;

export const MAIL_FORM_TEXT = {
    title: 'Настройки отправки',
    description: 'Сохраняются целиком, одним набором.',
    host: 'Сервер',
    hostHint: 'Только имя сервера. Почта Битрикс24 — smtp.bitrix24.tech, Яндекс — smtp.yandex.ru, Mail.ru — smtp.mail.ru; порт у всех 465.',
    port: 'Порт',
    login: 'Ящик',
    password: 'Пароль',
    passwordHint: 'Лучше пароль приложения из настроек почтового сервиса: обычный пароль ящика для отправки часто не принимают.',
    passwordKeep: 'Сохранён. Введите новый, чтобы заменить',
    passwordAgain: 'Введите пароль ящика заново',
    passwordNeeded: 'Введите пароль ящика',
    from: 'Отправитель',
    fromPlaceholder: 'как ящик',
    save: 'Сохранить',
    saving: 'Сохраняю…',
    saved: 'Почта сохранена, применится в течение минуты',
} as const;

export const MAIL_FIELD_ERRORS = {
    host: 'Укажите адрес сервера без https://, порта и пробелов',
    port: 'Порт — число от 1 до 65535',
    login: 'Укажите адрес почты ящика',
    from: 'Укажите адрес почты или оставьте поле пустым',
} as const;

export const MAIL_RESET_TEXT = {
    action: 'Вернуть настройки сервера',
    title: 'Вернуть настройки сервера?',
    description: 'Настройки почты из админки будут удалены, начнут действовать настройки сервера.',
    noEnvDescription: 'Настройки почты из админки будут удалены. Запасных настроек на сервере нет: письма перестанут уходить.',
    confirm: 'Вернуть',
    cancel: 'Отмена',
    done: 'Настройки из админки убраны',
} as const;

export const MAIL_TEST_TEXT = {
    title: 'Тестовое письмо',
    description: 'Отправляется с сохранёнными настройками.',
    placeholder: 'name@example.ru',
    send: 'Отправить тестовое письмо',
    sending: 'Отправляю…',
    unsaved: 'Есть несохранённые правки: сначала сохраните настройки.',
    notConfigured: 'Почта не настроена: отправлять нечем.',
    error: 'Проверка не выполнена',
} as const;

export const MAIL_ERROR_TEXT: ApiErrorTexts = {
    forbidden: 'Нет прав на настройки почты',
    unauthorized: 'Сессия истекла, войдите снова',
    notFound: 'Сервер не знает этой ручки: проверьте, что админка обновлена',
    badRequest: 'Сервер не принял настройки: проверьте поля',
    network: 'Сервер не отвечает',
    other: (status) => `Ошибка сервера (${status})`,
    unknown: 'Не удалось выполнить операцию',
};
