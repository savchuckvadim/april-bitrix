import { describe, expect, it } from 'vitest';
import { dealStagePickModeOf } from './setting-deal-stages';

describe('setting-deal-stages: настройка-стадии воронки', () => {
    it('число в коде выбора задаёт режим, остальные выборы — не стадии', () => {
        expect(dealStagePickModeOf('bitrix-deal-stage')).toBe('single');
        expect(dealStagePickModeOf('bitrix-deal-stages')).toBe('multi');
        expect(dealStagePickModeOf('bitrix-deal-fields')).toBeNull();
        expect(dealStagePickModeOf('bitrix-users')).toBeNull();
        expect(dealStagePickModeOf(undefined)).toBeNull();
    });
});
