import { describe, expect, it } from 'vitest';
import {
    companyAction,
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
        expect(companyAction(form, 'inn:1')).toBe('skip');
        expect(companyAction(form, 'inn:2')).toBe('merge');
        expect(withOverride(form, 'inn:1', 'merge').overrides).toEqual({});
    });

    it('счётчик своих решений не учитывает совпавшие со сменённым общим', () => {
        const form = withOverride(withOverride(initialWriteForm(), 'inn:1', 'skip'), 'inn:2', 'create');
        expect(overrideCount(form)).toBe(2);
        expect(overrideCount({ ...form, matchedCompanies: 'skip' })).toBe(1);
    });
});
