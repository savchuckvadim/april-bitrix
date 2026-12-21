import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SHELL_DIR = path.resolve(__dirname, '../..');

const sourcesOf = (dir: string): string[] =>
    readdirSync(dir).flatMap(name => {
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) return name === '__tests__' ? [] : sourcesOf(full);
        return /\.(ts|tsx)$/.test(name) ? [full] : [];
    });

/**
 * Скорость старта: шапка знает про вкладку «Счета» только флаг и маршрут. Код
 * вкладки (виджет, слайс, страница) в стартовый чанк не входит.
 */
describe('шапка не тянет вкладку «Счета» в стартовый чанк', () => {
    it.each(['widgets/invoices', 'entities/deal-invoice', 'pages/invoices'])(
        'ни один файл шапки не импортирует %s',
        forbidden => {
            const offenders = sourcesOf(SHELL_DIR).filter(file => {
                const source = readFileSync(file, 'utf8');
                return source.split(/\r?\n/).some(line => /^\s*(import|export)\b.*from\s/.test(line) && line.includes(forbidden));
            });
            expect(offenders).toEqual([]);
        },
    );

    it('в шапке есть файлы для проверки', () => {
        expect(sourcesOf(SHELL_DIR).length).toBeGreaterThan(3);
    });
});
