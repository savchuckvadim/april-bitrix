import { describe, expect, it } from 'vitest';
import type { ConnectionBoardStep } from '../../model';
import { ownerMark, ownerMarks } from './owner-mark.view';

const ownerStep = (
    status: ConnectionBoardStep['status'],
    waiting?: boolean,
): ConnectionBoardStep[] => [
    { code: 'client', status: 'done' },
    { code: 'owner', status, waiting },
];

describe('ownerMark', () => {
    it('не назначен или не подтвердил почту', () => {
        expect(ownerMark(ownerStep('todo', false))).toBe('нет владельца');
        expect(ownerMark(ownerStep('warn', true))).toBe(
            'почта не подтверждена',
        );
    });

    it('всё в порядке, организации ещё нет или шага нет — без отметки', () => {
        expect(ownerMark(ownerStep('done', false))).toBeNull();
        expect(ownerMark(ownerStep('blocked', false))).toBeNull();
        expect(ownerMark([])).toBeNull();
    });

    it('старый сервер не говорит, что ждём, — не додумываем', () => {
        expect(ownerMark(ownerStep('warn'))).toBeNull();
    });
});

describe('ownerMarks', () => {
    it('только порталы, где владельцу чего-то не хватает', () => {
        const marks = ownerMarks([
            { portalId: 1, steps: ownerStep('todo') },
            { portalId: 2, steps: ownerStep('done') },
            { portalId: 3, steps: ownerStep('warn', true) },
        ]);
        expect([...marks]).toEqual([
            [1, 'нет владельца'],
            [3, 'почта не подтверждена'],
        ]);
    });

    it('доски нет — отметок нет', () => {
        expect(ownerMarks([]).size).toBe(0);
    });
});
