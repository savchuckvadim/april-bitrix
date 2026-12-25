import { describe, expect, it } from 'vitest';
import {
    featureStatusView,
    requirementStatusView,
} from './feature-status.view';

describe('featureStatusView', () => {
    it.each([
        ['ready', 'готова', 'success'],
        ['partial', 'частично', 'warning'],
        ['off', 'не включена', 'neutral'],
        ['unknown', 'нет данных', 'muted'],
    ] as const)('%s — «%s»', (status, label, tone) => {
        expect(featureStatusView(status)).toEqual({ label, tone });
    });
});

describe('requirementStatusView', () => {
    it.each([
        ['ok', 'готово', 'success'],
        ['todo', 'нужно сделать', 'warning'],
        ['unknown', 'не проверяется', 'muted'],
    ] as const)('%s — «%s»', (status, label, tone) => {
        expect(requirementStatusView(status)).toEqual({ label, tone });
    });
});

describe('незнакомый статус', () => {
    // `constructor` есть у любого объекта — за известный статус не сойдёт.
    it.each(['paused', 'constructor'])('%s — как пришёл', status => {
        const view = { label: status, tone: 'muted' };

        expect(featureStatusView(status)).toEqual(view);
        expect(requirementStatusView(status)).toEqual(view);
    });
});
