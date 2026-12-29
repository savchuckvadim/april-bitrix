import { describe, expect, it } from 'vitest';
import { widgetsOutcome } from './widgets-outcome.view';

const report = (patch: object) =>
    JSON.stringify({ bound: 0, unbound: 0, errors: 0, total: 15, ...patch });

describe('widgetsOutcome', () => {
    it('поставлено и снято — успех с числами', () => {
        expect(widgetsOutcome(report({ bound: 4, unbound: 1 }), false)).toEqual(
            {
                tone: 'success',
                title: 'Виджеты обновлены',
                description: 'Поставлено: 4, снято: 1',
            },
        );
        expect(widgetsOutcome(report({ bound: 15 }), true).title).toBe(
            'Виджеты переустановлены',
        );
    });

    it('список пуст — предупреждение, даже если нажали «Переустановить»', () => {
        for (const force of [false, true]) {
            const outcome = widgetsOutcome(report({ total: 0 }), force);
            expect(outcome.tone).toBe('warning');
            expect(outcome.title).toContain('ничего не изменилось');
        }
    });

    it('часть мест не встала — предупреждение с числом ошибок', () => {
        expect(widgetsOutcome(report({ bound: 3, errors: 2 }), false)).toEqual({
            tone: 'warning',
            title: 'Виджеты обновлены не полностью',
            description: 'Поставлено: 3, снято: 0, ошибок: 2',
        });
    });

    it('менять было нечего — так и говорим', () => {
        expect(widgetsOutcome(report({}), false).description).toBe(
            'Всё уже стоит как нужно, мест: 15',
        );
    });

    it('ответ незнакомого вида — успех без чисел, без технического текста', () => {
        for (const details of [undefined, '', 'ok', 'null', '7']) {
            expect(widgetsOutcome(details, false)).toEqual({
                tone: 'success',
                title: 'Виджеты обновлены',
            });
        }
    });
});
