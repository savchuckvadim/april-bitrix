import { describe, expect, it } from 'vitest';
import {
    DEAL_RESAVE_LABEL,
    DEAL_RESAVING_LABEL,
    dealSaveFailureView,
    isDealSaveNoticeScreen,
} from '../deal-save-failure.util';

describe('объявление «Сделка не сохранена» на экранах документов', () => {
    it('сбой на шаге «Документ»: текст с причиной и кнопка «Пересохранить»', () => {
        expect(dealSaveFailureView({ failure: 'Network Error', isSending: false, isDocumentStep: true })).toEqual({
            visible: true,
            text: 'Сделка не сохранена: Network Error',
            retryLabel: DEAL_RESAVE_LABEL,
            retryDisabled: false,
        });
    });

    it('сбоя нет: объявления нет', () => {
        expect(dealSaveFailureView({ failure: null, isSending: false, isDocumentStep: true })).toMatchObject({
            visible: false,
        });
    });

    it('вне шага «Документ» объявление не показывается, сбой при этом не теряется', () => {
        expect(dealSaveFailureView({ failure: 'Network Error', isSending: false, isDocumentStep: false })).toMatchObject({
            visible: false,
        });
    });

    it('идёт повторное сохранение: объявление на месте, кнопка закрыта и в загрузке', () => {
        expect(dealSaveFailureView({ failure: 'Network Error', isSending: true, isDocumentStep: true })).toMatchObject({
            visible: true,
            retryLabel: DEAL_RESAVING_LABEL,
            retryDisabled: true,
        });
    });

    it('причина без висящей точки и пробелов читается одной фразой', () => {
        expect(dealSaveFailureView({ failure: ' Не записано поле. ', isSending: false, isDocumentStep: true }).text).toBe(
            'Сделка не сохранена: Не записано поле',
        );
    });

    it('пустая причина: объявление без двоеточия', () => {
        expect(dealSaveFailureView({ failure: '', isSending: false, isDocumentStep: true })).toMatchObject({
            visible: true,
            text: 'Сделка не сохранена',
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
