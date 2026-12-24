import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getComplectAttr, getComplectIcon, getComplectTone } from '../complect-theme';
import { COMPLECT_NUMBER_TO_CODE } from '../legacy-codes';

const tokens = readFileSync(
    resolve(__dirname, '../../../../../../../packages/ui/src/styles/themes/april-tokens.css'),
    'utf8',
);
const selectorsOf = (block: string): string[] => [...block.matchAll(/\[data-complect='([^']+)'\]/g)].map(match => match[1]!);
/** Блок стилей, в котором перечислен код: у комплектов одного семейства он общий */
const blockOf = (code: string): string | undefined =>
    tokens.split('}').find(block => selectorsOf(block).includes(code));

describe('тема комплекта', () => {
    it('«Максимум. Вся Россия» красится и подписывается как «Максимум»', () => {
        expect(getComplectAttr('maximumRussia')).toBe(getComplectAttr('maximum'));
        expect(getComplectTone('maximumRussia')).toBe('complect-universal');
        expect(getComplectIcon('maximumRussia')).toBe(getComplectIcon('maximum'));
    });

    it('у каждого известного комплекта атрибут попадает в тот же блок токенов, что и его код', () => {
        for (const code of Object.values(COMPLECT_NUMBER_TO_CODE)) {
            const attr = getComplectAttr(code)!;
            expect(blockOf(attr), code).toBeDefined();
            expect(blockOf(attr), code).toBe(blockOf(code));
        }
    });

    it('неизвестный код отдаётся как есть, без кода атрибута нет', () => {
        expect(getComplectAttr('nova')).toBe('nova');
        expect(getComplectAttr(null)).toBeUndefined();
    });
});
