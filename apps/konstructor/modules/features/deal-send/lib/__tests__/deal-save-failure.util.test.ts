import { describe, expect, it } from 'vitest';
import {
    DEAL_RESAVE_LABEL,
    DEAL_RESAVING_LABEL,
    dealSaveFailureView,
    isDealSaveNoticeScreen,
} from '../deal-save-failure.util';

const BASE = { failure: 'Network Error', isFinal: false, isSending: false, isDocumentStep: true };

describe('объявление «Сделка не сохранена» на экранах документов', () => {
    it('сбой на шаге «Документ»: текст с причиной и кнопка «Пересохранить»', () => {
        expect(dealSaveFailureView(BASE)).toEqual({
            visible: true,
            text: 'Сделка не сохранена: Network Error',
            canRetry: true,
            retryLabel: DEAL_RESAVE_LABEL,
            retryDisabled: false,
        });
    });

    it('сбоя нет: объявления нет', () => {
        expect(dealSaveFailureView({ ...BASE, failure: null })).toMatchObject({
            visible: false,
        });
    });

    it('вне шага «Документ» объявление не показывается, сбой при этом не теряется', () => {
        expect(dealSaveFailureView({ ...BASE, isDocumentStep: false })).toMatchObject({
            visible: false,
        });
    });

    it('идёт повторное сохранение: объявление на месте, кнопка закрыта и в загрузке', () => {
        expect(dealSaveFailureView({ ...BASE, isSending: true })).toMatchObject({
            visible: true,
            retryLabel: DEAL_RESAVING_LABEL,
            retryDisabled: true,
        });
    });

    it('причина без висящей точки и пробелов читается одной фразой', () => {
        expect(dealSaveFailureView({ ...BASE, failure: ' Не записано поле. ' }).text).toBe(
            'Сделка не сохранена: Не записано поле',
        );
    });

    it('пустая причина: объявление без двоеточия', () => {
        expect(dealSaveFailureView({ ...BASE, failure: '' })).toMatchObject({
            visible: true,
            text: 'Сделка не сохранена',
        });
    });

    it('сбой периода, из которого ушли: причина своей фразой, «Пересохранить» записало бы другой период', () => {
        const failure = 'Текущий период сохранён не до конца. Вернитесь в него и сохраните ещё раз';
        expect(dealSaveFailureView({ ...BASE, failure, isFinal: true })).toMatchObject({
            visible: true,
            text: failure,
            canRetry: false,
        });
    });
});

describe('где стоит объявление «Сделка не сохранена»', () => {
    it('хаб «Документ» и экраны документов', () => {
        expect(isDealSaveNoticeScreen('/document')).toBe(true);
        expect(isDealSaveNoticeScreen('/document/offer')).toBe(true);
        expect(isDealSaveNoticeScreen('/document/supply-report')).toBe(true);
    });

    it('на форме счёта объявления нет, хотя она — шаг «Документ»: «Пересохранить» записал бы её черновик', () => {
        expect(isDealSaveNoticeScreen('/invoices/new')).toBe(false);
        expect(isDealSaveNoticeScreen('/express/invoice')).toBe(false);
        expect(isDealSaveNoticeScreen('/invoices')).toBe(false);
        expect(isDealSaveNoticeScreen('/prices')).toBe(false);
    });
});
