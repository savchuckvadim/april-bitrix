import { describe, expect, it } from 'vitest';
import type { BXUser } from '@workspace/bx';
import { isSamePerson, toParticipantOptions } from '../participant-options';

const person = (user: Partial<BXUser>) => user as BXUser;

describe('участники плана в списке', () => {
    it('фамилия, имя и должность', () => {
        expect(
            toParticipantOptions([
                person({
                    ID: 7,
                    NAME: ' Анна ',
                    LAST_NAME: 'Белова',
                    WORK_POSITION: 'Менеджер сервиса',
                }),
            ]),
        ).toEqual([
            {
                value: '7',
                label: 'Белова Анна',
                hint: 'Менеджер сервиса',
                keywords: ['7'],
            },
        ]);
    });

    it('чего нет в карточке, того нет и в подписи', () => {
        const labels = toParticipantOptions([
            person({ ID: 1, NAME: 'Пётр', LAST_NAME: '' }),
            person({ ID: 2, EMAIL: 'new@example.com' }),
            person({ ID: 3 }),
        ]).map(option => option.label);

        expect(labels).toEqual([
            'Пётр',
            'new@example.com',
            'Сотрудник без имени',
        ]);
    });

    it('полные тёзки отличаются номером', () => {
        const twin = { NAME: 'Иван', LAST_NAME: 'Петров' };
        const [first, second] = toParticipantOptions([
            person({ ID: 8, ...twin }),
            person({ ID: 9, ...twin }),
        ]);

        expect(first.label).toBe(second.label);
        expect(first.keywords).not.toEqual(second.keywords);
    });
});

describe('isSamePerson', () => {
    it('номер бывает и числом, и строкой', () => {
        expect(isSamePerson(person({ ID: 107 }), '107')).toBe(true);
        expect(isSamePerson(person({ ID: 107 }), '7')).toBe(false);
    });

    it('никто не выбран — любой выбор новый', () => {
        expect(isSamePerson(null, '7')).toBe(false);
    });
});
