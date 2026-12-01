import { describe, expect, it } from 'vitest';
import { recipientInnNote } from '../recipient-inn-note.util';

const ORG = '7707083893';
const OTHER = '5001007329';

describe('recipientInnNote', () => {
    it('ИНН совпадает с реквизитом: «из реквизитов», вернуть нечего', () => {
        expect(recipientInnNote(ORG, ORG)).toEqual({ kind: 'requisite', text: 'из реквизитов', canRestore: false });
        expect(recipientInnNote(' 7707 083893 ', ORG)?.kind).toBe('requisite');
    });

    it('свой верный ИНН при реквизите: можно вернуть ИНН реквизита', () => {
        expect(recipientInnNote(OTHER, ORG)).toEqual({ kind: 'replaced', text: 'свой ИНН', canRestore: true });
        expect(recipientInnNote('', ORG)?.kind).toBe('replaced');
    });

    it('свой ИНН с ошибкой: строка красная, вернуть можно при реквизите', () => {
        expect(recipientInnNote('7707083894', ORG)).toMatchObject({ kind: 'invalid', canRestore: true });
        expect(recipientInnNote('12345', null)).toMatchObject({ kind: 'invalid', canRestore: false });
    });

    it('реквизита с ИНН нет, ИНН верный или пустой: пояснять нечего', () => {
        expect(recipientInnNote(OTHER, null)).toBeNull();
        expect(recipientInnNote('', null)).toBeNull();
    });
});
