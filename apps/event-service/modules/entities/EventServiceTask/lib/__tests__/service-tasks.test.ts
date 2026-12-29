import { describe, expect, it } from 'vitest';
import type { BXTask } from '@workspace/bx';
import { createInitialStatePlanItems } from '@/modules/entities/EventPlan/lib/sevice/plan-service-util';
import { getOverdueStatus, toEventTasks } from '../service-tasks';

const task = (fields: Record<string, unknown>) =>
    ({
        id: '31',
        title: 'Обучение: поиск по базе',
        description: 'Инициатива: входящий\nТип коммуникации: Выезд',
        groupId: '100',
        deadline: '2020-03-05T15:30:00+03:00',
        ...fields,
    }) as unknown as BXTask;

describe('toEventTasks', () => {
    it('обычная задача: тип, название и связь из заголовка и описания', () => {
        const [result] = toEventTasks(
            [task({})],
            createInitialStatePlanItems(),
            [201, 202],
        );

        expect(result).toMatchObject({
            id: '31',
            groupId: '100',
            name: 'поиск по базе',
            type: 'Обучение',
            eventType: 'edu',
            initiative: 'incoming',
            communicationType: 'face',
            isExpired: 'yes',
            presentation: null,
            dealBase: null,
        });
        expect(result.deadline).toMatch(/^5 марта 2020 \d{2}:\d{2}$/);
    });

    it('задача из второй группы сигналов — тоже сигнал', () => {
        const [result] = toEventTasks(
            [task({ groupId: '202' })],
            createInitialStatePlanItems(),
            [201, 202],
        );

        expect(result).toMatchObject({
            eventType: 'signal',
            type: 'Сервисный сигнал',
            initiative: 'incoming',
            communicationType: 'signal',
        });
    });

    it('без срока подпись пустая, и задача не просрочена', () => {
        const [result] = toEventTasks([task({ deadline: null })], [], []);
        expect(result.deadline).toBe('');
        expect(result.isExpired).toBe('no');
    });
});

describe('getOverdueStatus', () => {
    const now = new Date(2026, 0, 15, 12, 0);

    it.each([
        ['yes', new Date(2026, 0, 15, 11, 0)],
        ['almost', new Date(2026, 0, 15, 18, 0)],
        ['no', new Date(2026, 0, 16, 9, 0)],
    ])('%s', (status, deadline) => {
        expect(getOverdueStatus(deadline.toISOString(), now)).toBe(status);
    });
});
