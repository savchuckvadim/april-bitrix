import { describe, expect, it } from 'vitest';
import {
    companyDecision,
    initialWriteForm,
    overrideCount,
    withOverride,
} from '../lib/data-import-write-form';

describe('выбор перед записью', () => {
    it('по умолчанию — как у бэка: новые создаём, совпавшие дописываем, ответственных нет', () => {
        expect(initialWriteForm()).toEqual({
            responsibleIds: [],
            newCompanies: 'create',
            matchedCompanies: 'merge',
            overrides: {},
        });
    });

    it('точечное решение хранится, только если отличается от общего', () => {
        const form = withOverride(initialWriteForm(), 'inn:1', 'skip');
        expect(form.overrides).toEqual({ 'inn:1': 'skip' });
        expect(companyDecision(form, 'inn:1').action).toBe('skip');
        expect(companyDecision(form, 'inn:2').action).toBe('merge');
        expect(withOverride(form, 'inn:1', 'merge').overrides).toEqual({});
    });

    it('счётчик своих решений не учитывает совпавшие со сменённым общим', () => {
        const form = withOverride(withOverride(initialWriteForm(), 'inn:1', 'skip'), 'inn:2', 'create');
        expect(overrideCount(form)).toBe(2);
        expect(overrideCount({ ...form, matchedCompanies: 'skip' })).toBe(1);
    });
});

describe('компания, которой дописать некуда (совпал контакт без компании)', () => {
    it('по умолчанию — решение для новых, «дописать» не бывает', () => {
        const form = initialWriteForm();
        expect(companyDecision(form, 'k', false)).toEqual({
            action: 'create',
            base: 'create',
            canMerge: false,
        });
        expect(companyDecision({ ...form, newCompanies: 'skip' }, 'k', false).action).toBe('skip');
    });

    it('точечное «дописать», выбранное раньше, запись выполнит как «создать»', () => {
        const form = { ...initialWriteForm(), overrides: { k: 'merge' as const } };
        expect(companyDecision(form, 'k', false).action).toBe('create');
    });

    it('точечное решение сверяется с решением для новых, а не для совпавших', () => {
        const form = {
            ...initialWriteForm(),
            newCompanies: 'skip' as const,
            matchedCompanies: 'create' as const,
        };
        const chosen = withOverride(form, 'k', 'create', companyDecision(form, 'k', false).base);
        expect(chosen.overrides).toEqual({ k: 'create' });
        expect(companyDecision(chosen, 'k', false).action).toBe('create');
        expect(withOverride(chosen, 'k', 'skip', 'skip').overrides).toEqual({});
    });
});
