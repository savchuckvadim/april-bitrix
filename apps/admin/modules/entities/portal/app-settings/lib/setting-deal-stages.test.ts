import { describe, expect, it } from 'vitest';
import {
    dealStagePickModeOf,
    missingStageIds,
    orderPickableStages,
    parseStageIds,
} from './setting-deal-stages';

/** Живые стадии «ОП Основной» gsr: коды сгенерировал Битрикс. */
const stages = [
    { id: 'C97:NEW', name: 'Холодные' },
    { id: 'C97:UC_YJOC8K', name: 'Прозвон' },
    { id: 'C97:UC_8144OL', name: 'Дозвон' },
    { id: 'C97:UC_EEKDAI', name: 'Не трогать' },
    { id: 'C97:PREPARATION', name: 'Переговоры' },
];

describe('setting-deal-stages: настройка-стадии воронки', () => {
    it('число в коде выбора задаёт режим, остальные выборы — не стадии', () => {
        expect(dealStagePickModeOf('bitrix-deal-stage')).toBe('single');
        expect(dealStagePickModeOf('bitrix-deal-stages')).toBe('multi');
        expect(dealStagePickModeOf('bitrix-deal-fields')).toBeNull();
        expect(dealStagePickModeOf('bitrix-users')).toBeNull();
        expect(dealStagePickModeOf(undefined)).toBeNull();
    });

    it('значение → коды стадий без повторов, регистр сохраняется', () => {
        // Верхний регистр здесь был бы ошибкой: Битрикс принимает код
        // стадии только как есть, иначе стадии «нет».
        expect(parseStageIds('C97:UC_YJOC8K, C97:UC_8144OL')).toEqual([
            'C97:UC_YJOC8K',
            'C97:UC_8144OL',
        ]);
        expect(parseStageIds('C97:UC_YJOC8K,C97:UC_YJOC8K')).toEqual([
            'C97:UC_YJOC8K',
        ]);
        expect(parseStageIds(null)).toEqual([]);
        expect(parseStageIds(42)).toEqual([]);
    });

    it('выбранные стадии идут первыми и видны вопреки поиску', () => {
        const selected = new Set(['C97:UC_EEKDAI']);
        const ordered = orderPickableStages(stages, selected, 'прозвон');
        expect(ordered.map(stage => stage.id)).toEqual([
            'C97:UC_EEKDAI',
            'C97:UC_YJOC8K',
        ]);
    });

    it('поиск идёт и по названию, и по коду стадии', () => {
        expect(
            orderPickableStages(stages, new Set(), 'uc_8144').map(s => s.id),
        ).toEqual(['C97:UC_8144OL']);
        expect(
            orderPickableStages(stages, new Set(), 'Дозвон').map(s => s.id),
        ).toEqual(['C97:UC_8144OL']);
    });

    it('пустой поиск отдаёт все стадии в порядке портала', () => {
        expect(orderPickableStages(stages, new Set(), '  ')).toHaveLength(5);
    });

    it('выбранные стадии, которых на портале нет, перечисляются отдельно', () => {
        expect(
            missingStageIds(['C97:UC_YJOC8K', 'C97:UC_GONE'], stages),
        ).toEqual(['C97:UC_GONE']);
        expect(missingStageIds([], stages)).toEqual([]);
    });
});
