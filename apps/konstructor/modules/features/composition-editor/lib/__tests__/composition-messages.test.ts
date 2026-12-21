import { describe, expect, it } from 'vitest';
import { violation } from '@/modules/entities/composition';
import { groupCompositionMessages } from '../composition-messages.util';

const otherWarning = violation('academy/term', 'Академия не подходит под срок', 'warning');
const otherError = violation('star/required', 'СТАР обязателен');
const codes = (items: { code: string }[]) => items.map(item => item.code);

describe('группы сообщений', () => {
    it('красные — отказ действия и ошибки состава, жёлтые — подсветка, синие — автоправки', () => {
        const blocked = violation('lt/limit', 'Лимит пакетов LT');
        const groups = groupCompositionMessages({
            violations: [otherWarning, otherError],
            blocked: [blocked],
            autoFixes: ['Добавлен блок «Регион»'],
        });
        expect(codes(groups.errors)).toEqual(['lt/limit', 'star/required']);
        expect(codes(groups.warnings)).toEqual(['academy/term']);
        expect(groups.autoFixes).toEqual(['Добавлен блок «Регион»']);
        expect(groups.empty).toBe(false);
    });

    it('сказать нечего — пусто', () => {
        expect(groupCompositionMessages({ violations: [], blocked: [], autoFixes: [] }).empty).toBe(true);
    });
});
