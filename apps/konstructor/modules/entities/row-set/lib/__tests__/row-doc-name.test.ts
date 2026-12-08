import { describe, expect, it } from 'vitest';
import { rowDocName } from '../row/row-name.util';

const names = (name: string, alternativeName: string | null) => ({
    names: { name, shortName: name, alternativeName },
});

describe('rowDocName', () => {
    it('своё имя с «Цен» побеждает исходное', () => {
        expect(rowDocName(names('Гарант-Юрист', 'Юрист для бухгалтерии'))).toBe('Юрист для бухгалтерии');
    });

    it('без своего имени или с пустым — исходное', () => {
        expect(rowDocName(names('Гарант-Юрист', null))).toBe('Гарант-Юрист');
        expect(rowDocName(names('Гарант-Юрист', '   '))).toBe('Гарант-Юрист');
    });
});
