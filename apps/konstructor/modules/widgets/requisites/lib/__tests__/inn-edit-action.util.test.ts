import { describe, expect, it } from 'vitest';
import { resolveInnEditAction, type InnEditActionInput } from '../inn-edit-action.util';

const input = (patch: Partial<InnEditActionInput>): InnEditActionInput => ({
    hasBundle: true,
    hasSavedCurrent: false,
    canCreateFromInn: false,
    ...patch,
});

describe('нажатие на ИНН в шапке', () => {
    it('есть текущий реквизит — окно его правки', () => {
        expect(resolveInnEditAction(input({ hasSavedCurrent: true, canCreateFromInn: true }))).toBe('edit-current');
    });

    it('реквизитов нет, ИНН в компании есть — «Создать реквизиты по ИНН»', () => {
        expect(resolveInnEditAction(input({ canCreateFromInn: true }))).toBe('from-inn');
    });

    it('реквизитов нет и ИНН нет — новый реквизит', () => {
        expect(resolveInnEditAction(input({}))).toBe('new');
    });

    it('реквизиты не загрузились — ничего, экран сам скажет об этом', () => {
        expect(resolveInnEditAction(input({ hasBundle: false, hasSavedCurrent: true }))).toBe('none');
    });
});
