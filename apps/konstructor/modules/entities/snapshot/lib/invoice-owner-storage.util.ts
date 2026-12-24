import type { InvoiceNumberOwner } from '../model/types';
import { readInvoiceNumberOwner } from './v2/snapshot-provider.util';

/**
 * Копия пар «номер счёта — поставщик» в браузере, по сделке, свежая первой.
 * Нужна там, где слепок пару не удержал: слепка нет, он v1, запись не дошла до
 * сервера или её перекрыла вторая вкладка. Пар несколько: вкладка, не знающая
 * о новом счёте, пишет свою прежнюю пару и новую не вытесняет. Хранилище
 * недоступно (приватный режим, запрет сторонних данных во фрейме) — копии
 * просто нет.
 */
const storageKey = (domain: string, dealId: number): string => `konstructor:invoice-owner:${domain}:${dealId}`;

/** Сколько последних номеров сделки помнит браузер. */
const STORED_PAIRS = 10;

/** Пары из браузера; копии нет, она битая или хранилище недоступно — пусто. */
export const readStoredInvoiceOwners = (domain: string, dealId: number): InvoiceNumberOwner[] => {
    try {
        const raw = localStorage.getItem(storageKey(domain, dealId));
        const stored: unknown = raw ? JSON.parse(raw) : null;
        if (!Array.isArray(stored)) return [];
        return stored
            .map(pair => readInvoiceNumberOwner({ invoiceNumberOwner: pair as InvoiceNumberOwner }))
            .filter(pair => pair !== null);
    } catch {
        return [];
    }
};

/** Пара становится первой; прежняя пара того же номера заменяется. */
export const storeInvoiceOwner = (domain: string, dealId: number, owner: InvoiceNumberOwner): void => {
    const others = readStoredInvoiceOwners(domain, dealId).filter(pair => pair.number !== owner.number);
    try {
        localStorage.setItem(storageKey(domain, dealId), JSON.stringify([owner, ...others].slice(0, STORED_PAIRS)));
    } catch {
        // копия необязательна: пара уходит и в слепок сделки
    }
};
