import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { copyrightLine } from './footer-copyright';

const APP_DIR = path.resolve(__dirname, '../../..');

/** Все файлы разметки приложения (tsx) внутри папки, рекурсивно. */
const markupFiles = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return markupFiles(full);
        return entry.name.endsWith('.tsx') ? [full] : [];
    });

describe('строка об авторских правах в подвале', () => {
    it('на сервере и при первом рендере года нет', () => {
        expect(copyrightLine(null)).toBe('© April CRM. Все права защищены.');
    });

    it('в браузере подставляется текущий год', () => {
        expect(copyrightLine(new Date(2027, 0, 1))).toBe(
            '© 2027 April CRM. Все права защищены.',
        );
    });

    it('год берётся из переданной даты, а не из часов сборки', () => {
        expect(copyrightLine(new Date(2026, 11, 31, 23, 59))).toContain('2026');
        expect(copyrightLine(new Date(2031, 5, 15))).toContain('2031');
    });
});

describe('разметка страниц не зависит от часов', () => {
    it('текущая дата не вычисляется прямо в разметке', () => {
        // Страница собрана заранее: значение из сборки разойдётся с браузером,
        // и вместо страницы откроется экран ошибки (так было 1 января 2027).
        const offenders = markupFiles(APP_DIR).filter(file =>
            /\{\s*new Date\(\)/.test(readFileSync(file, 'utf8')),
        );

        expect(offenders.map(file => path.relative(APP_DIR, file))).toEqual([]);
    });
});
