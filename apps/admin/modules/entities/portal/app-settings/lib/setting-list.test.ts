import { describe, expect, it } from 'vitest';
import {
    formatSettingList,
    parseSettingList,
    pickedSettingCodes,
} from './setting-list';

describe('setting-list: значение-список через запятую', () => {
    it('разбирает коды без повторов и не меняет их регистр', () => {
        // Верхний регистр был бы ошибкой: код стадии Битрикс принимает
        // только как есть, иначе стадии «нет».
        expect(parseSettingList('C97:UC_YJOC8K, C97:uc_8144ol')).toEqual([
            'C97:UC_YJOC8K',
            'C97:uc_8144ol',
        ]);
        expect(parseSettingList('34,34, ,66')).toEqual(['34', '66']);
        expect(parseSettingList(null)).toEqual([]);
        expect(parseSettingList(42)).toEqual([]);
    });

    it('пустой список — сброс на значение по умолчанию', () => {
        expect(formatSettingList(['34', '66'])).toBe('34,66');
        expect(formatSettingList([])).toBeNull();
        expect(formatSettingList([], '')).toBeNull();
    });

    it('у списка с непустым дефолтом снятые отметки сохраняются пустой строкой', () => {
        expect(formatSettingList([], 'week,month')).toBe('');
        expect(formatSettingList(['week'], 'week,month')).toBe('week');
    });

    it('ключ не задан — отмечено то, что действует по умолчанию', () => {
        expect(pickedSettingCodes(null, 'week,month')).toEqual([
            'week',
            'month',
        ]);
        expect(pickedSettingCodes('month', 'week,month')).toEqual(['month']);
        // отметки сняли намеренно: дефолт не возвращается
        expect(pickedSettingCodes('', 'week,month')).toEqual([]);
        expect(pickedSettingCodes(null, '')).toEqual([]);
    });
});
