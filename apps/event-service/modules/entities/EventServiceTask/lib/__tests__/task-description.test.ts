import { describe, expect, it } from 'vitest';
import { parseTaskDescription } from '../task-description';

describe('parseTaskDescription: кто и как связывается', () => {
    it('читает обе строки описания', () => {
        expect(
            parseTaskDescription(
                'Событие\r\nИнициатива: входящий\r\nТип коммуникации: Электронная почта\r\n',
                false,
            ),
        ).toEqual({ initiative: 'incoming', communicationType: 'mail' });
    });

    it.each([['Просто текст'], [''], [null], [undefined]])(
        'в описании %j подписей нет: исходящий звонок',
        description => {
            expect(parseTaskDescription(description, false)).toEqual({
                initiative: 'outgoing',
                communicationType: 'call',
            });
        },
    );

    it('у сигнала описание не читаем', () => {
        expect(parseTaskDescription('Инициатива: исходящий', true)).toEqual({
            initiative: 'incoming',
            communicationType: 'signal',
        });
    });
});
