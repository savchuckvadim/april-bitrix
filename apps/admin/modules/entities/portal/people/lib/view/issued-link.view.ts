import {
    ISSUED_LINK_TEXT as TEXT,
    ISSUED_LINK_TITLE,
} from '../../consts/enroll.const';
import type {
    EnrollLetter,
    IssuedLink,
    IssuedLinkView,
    TelegramLink,
} from '../../model';

/** «1 января 2027 г. в 12:30»; время не разобрали — null. */
export const expiresText = (iso: string): string | null => {
    const date = new Date(iso);
    return Number.isNaN(date.getTime())
        ? null
        : date.toLocaleString('ru-RU', {
              dateStyle: 'long',
              timeStyle: 'short',
          });
};

const letterNote = (letter: EnrollLetter, emailSent: boolean): string => {
    if (emailSent) return TEXT.sent;
    return letter === 'none' ? TEXT.notRequested : TEXT.notSent;
};

/** Ссылка на пароль или для подтверждения почты. */
export const letterLinkView = (
    letter: EnrollLetter,
    link: IssuedLink,
): IssuedLinkView => ({
    title: ISSUED_LINK_TITLE[letter],
    note: letterNote(letter, link.emailSent),
    isWarning: !link.emailSent && letter !== 'none',
    value: link.url,
    expires: expiresText(link.expiresAt),
});

/** Ссылка для Telegram; имя бота не настроено — команда с кодом. */
export const telegramLinkView = (link: TelegramLink): IssuedLinkView => ({
    title: link.url === null ? TEXT.telegramCodeTitle : TEXT.telegramTitle,
    note: link.url === null ? TEXT.telegramCodeNote : TEXT.telegramNote,
    isWarning: link.url === null,
    value: link.url ?? `/start ${link.code}`,
    expires: expiresText(link.expiresAt),
});
