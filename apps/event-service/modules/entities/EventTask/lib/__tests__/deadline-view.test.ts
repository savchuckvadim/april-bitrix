import { describe, expect, it } from 'vitest';
import { getDeadlineView } from '../deadline-view';

const DEADLINE = '26 декабря 2026 14:00';

describe('getDeadlineView', () => {
    it.each([
        ['no', DEADLINE, 'text-muted-foreground'],
        ['almost', `скоро · ${DEADLINE}`, 'var(--warning)'],
        ['yes', `просрочен · ${DEADLINE}`, 'text-destructive'],
    ] as const)('%s', (isExpired, text, color) => {
        const view = getDeadlineView({ deadline: DEADLINE, isExpired });
        expect(view.text).toBe(text);
        expect(view.className).toContain(color);
    });

    it('срока нет — так и сказано, без тревожного цвета', () => {
        expect(getDeadlineView({ deadline: '', isExpired: 'yes' })).toEqual({
            text: 'без срока',
            className: 'text-muted-foreground',
        });
    });
});
