import { describe, expect, it } from 'vitest';
import {
    attentionWarnings,
    issuedFileLinks,
    issuedNumbersText,
    manualCheckText,
    needsManualCheck,
    warningsText,
} from '../issued-result.util';
import { shouldMarkDefaultComposition } from '../default-composition.util';

const item = (patch: Record<string, unknown> = {}) => ({
    id: 'inv-1',
    number: '120',
    setKind: 'general' as const,
    setIndex: 0,
    name: 'Счёт',
    link: 'https://our.test/120.pdf',
    bitrixLink: 'https://portal.test/disk/120.pdf',
    sum: 1000,
    ...patch,
});

describe('результат выдачи', () => {
    it('всё записалось: можно уходить на вкладку', () => {
        expect(needsManualCheck({ savedToDeal: true, invoices: [item()] })).toBe(false);
    });

    it('файл не лёг на Диск: экран остаётся, ссылка на наш сервер', () => {
        const response = { savedToDeal: false, invoices: [item({ bitrixLink: null })] };
        expect(needsManualCheck(response)).toBe(true);
        expect(issuedFileLinks(response)[0]!.url).toBe('https://our.test/120.pdf');
        expect(manualCheckText(response)).toMatch(/Диск Битрикса/);
    });

    it('счёта нет в журнале (id пуст): экран остаётся', () => {
        const response = { savedToDeal: true, invoices: [item({ id: null })] };
        expect(needsManualCheck(response)).toBe(true);
        expect(manualCheckText(response)).toMatch(/журнал/);
    });

    it('ссылка предпочитает файл на Диске Битрикса', () => {
        expect(issuedFileLinks({ invoices: [item()] })[0]!.url).toBe('https://portal.test/disk/120.pdf');
    });

    it('номера и замечания', () => {
        expect(issuedNumbersText({ invoiceNumber: '121', invoices: [item()] })).toBe('121');
        expect(issuedNumbersText({ invoiceNumber: null, invoices: [item(), item({ id: 'b' })] })).toBe('120');
        expect(warningsText(['а', 'б'])).toBe('• а\n• б');
    });

    it('номер от нумератора — обычный случай, запасной номер остаётся предупреждением', () => {
        const spare = 'Номер счёта не указан, нумератор счетов у поставщика не настроен: выдан запасной номер № 412-77';
        expect(
            attentionWarnings(['Номер счёта не указан: взят следующий номер нумератора № Г1-1', spare, 'Товары не записаны']),
        ).toEqual([spare, 'Товары не записаны']);
    });
});

describe('наполнение по умолчанию', () => {
    const base = { isReady: true, hadBuild: false, hasMainRow: true, reviewState: undefined };

    it('быстрый счёт, строку собрали в форме: пометка ставится', () => {
        expect(shouldMarkDefaultComposition(base)).toBe(true);
    });

    it('сборка пришла со сделкой, форма не готова, строки нет или пометка уже есть: не ставится', () => {
        expect(shouldMarkDefaultComposition({ ...base, hadBuild: true })).toBe(false);
        expect(shouldMarkDefaultComposition({ ...base, isReady: false })).toBe(false);
        expect(shouldMarkDefaultComposition({ ...base, hasMainRow: false })).toBe(false);
        expect(shouldMarkDefaultComposition({ ...base, reviewState: true })).toBe(false);
    });
});
