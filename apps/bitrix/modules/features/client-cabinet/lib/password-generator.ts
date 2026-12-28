import { passwordProblem } from './cabinet-texts';

/** Без похожих знаков (0 и O, 1 и l, I): пароль иногда переписывают руками. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const LENGTH = 14;

/** Случайный знак; «лишние» значения отбрасываем — все знаки равновероятны. */
function randomChar(): string {
    const limit = 256 - (256 % ALPHABET.length);
    const [value = 0] = crypto.getRandomValues(new Uint8Array(1));
    return value < limit ? ALPHABET.charAt(value % ALPHABET.length) : randomChar();
}

/** Случайный пароль, который примет сервер: есть и буква, и цифра. */
export function generatePassword(): string {
    const password = Array.from({ length: LENGTH }, randomChar).join('');
    return passwordProblem(password) ? generatePassword() : password;
}
