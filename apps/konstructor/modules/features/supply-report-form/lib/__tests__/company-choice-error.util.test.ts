import { describe, expect, it } from 'vitest';
import { companyChoiceError } from '../company-choice-error.util';

describe('выбор в блоке «Клиент» не записан', () => {
    it('нет прав на компанию: повторить выбор не предлагаем, названо, кто может помочь', () => {
        const text = companyChoiceError('Источник', 'denied');
        expect(text).toContain('«Источник» не записано: у вас нет прав менять компанию');
        expect(text).toContain('того, кто ведёт клиента');
        expect(text).not.toContain('ещё раз');
    });

    it('сбой связи: выбрать значение ещё раз', () => {
        expect(companyChoiceError('Источник', 'failed')).toBe('«Источник» не записано в компанию: выберите значение ещё раз');
    });
});
