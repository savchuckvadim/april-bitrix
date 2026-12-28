import { describe, expect, it } from 'vitest';
import { violation } from '@/modules/entities/composition';
import { groupCompositionMessages } from '../composition-messages.util';
import { buildNoticeBar } from '../notice-bar.util';

const group = (data: Parameters<typeof groupCompositionMessages>[0]) => groupCompositionMessages(data);

describe('строка оповещений экрана', () => {
    it('сказать нечего — строки нет', () => {
        const bar = buildNoticeBar(group({ violations: [], blocked: [], autoFixes: [] }), null);
        expect(bar.lead).toBeNull();
        expect(bar.more).toBe(0);
    });

    it('красное важнее подсказки комплекта, подсказка важнее автоправки', () => {
        const bar = buildNoticeBar(
            group({
                violations: [violation('star/required', 'СТАР обязателен')],
                blocked: [],
                autoFixes: ['Добавлен блок'],
            }),
            'Отмеченные блоки соответствуют «Универсал», выбран «Классик»',
        );
        expect(bar.lines.map(line => line.id)).toEqual(['e:star/required', 'fit', 'a:0']);
        expect(bar.lead?.tone).toBe('error');
        expect(bar.more).toBe(2);
    });

    it('ошибка состава стоит первой, отказ последнего действия важнее неё', () => {
        const data = {
            violations: [violation('weight/mismatch', 'Неправильный вес комплекта', 'warning')],
            autoFixes: [],
            levels: { filling: 'errors', lt: 'warnings' } as const,
        };
        const calm = buildNoticeBar(group({ ...data, blocked: [] }), 'подсказка');
        expect(calm.lead).toMatchObject({ id: 'x:weight/mismatch', tone: 'alert' });

        const refused = buildNoticeBar(group({ ...data, blocked: [violation('lt/pinned', 'Входит всегда')] }), null);
        expect(refused.lines.map(line => line.tone)).toEqual(['error', 'alert']);
    });

    it('одна подсказка — «ещё» нет', () => {
        const bar = buildNoticeBar(group({ violations: [], blocked: [], autoFixes: [] }), 'подсказка');
        expect(bar.lead?.id).toBe('fit');
        expect(bar.more).toBe(0);
    });
});
