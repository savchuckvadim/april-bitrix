import { EV_CONTACT_PROP } from '../type/event-contact-type';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[1-9]\d{1,14}$/;

/** Телефон без пробелов, скобок и дефисов: к самому номеру они не относятся. */
export const normalizePhone = (value: string): string =>
    value.replace(/[\s()\-.]/g, '');

/** Текст ошибки; пустая строка — значение годится. */
export const validateInput = (value: string, prop: EV_CONTACT_PROP): string => {
    if (prop === EV_CONTACT_PROP.EMAIL && !EMAIL.test(value.trim())) {
        return 'Некорректный email';
    }
    if (prop === EV_CONTACT_PROP.PHONE && !PHONE.test(normalizePhone(value))) {
        return 'Некорректный телефон';
    }
    return '';
};

export const chunkArray = <T>(arr: T[], chunkSize: number): T[][] => {
    const chunks: T[][] = [];
    for (let i = 0; i < arr.length; i += chunkSize) {
        chunks.push(arr.slice(i, i + chunkSize));
    }
    return chunks;
};
