import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const APP_ROOT = path.resolve(__dirname, '../../../..');
const SKIP_DIRS = new Set([
    'node_modules',
    '.next',
    '.turbo',
    'dist',
    '__tests__',
]);
const SOURCE_FILE = /\.(ts|tsx|js|mjs|json)$|^\.env\.example$/;

/** Старые серверы и пакеты, которые на них смотрят. */
const LEGACY: Array<[name: string, pattern: RegExp]> = [
    ['Laravel', /garant-app\.ru|april-online\.ru/],
    ['старый единый бэк', /(?<!log\.)\bback\.april-app\.ru/],
    ['hook', /april-hook\.ru/],
    ['старый event-сервис', /\bevent\.april-app\.ru/],
    ['AI-помощник', /helper\.april-app\.ru/],
    ['старые фронты', /\bfront\.april-app\.ru/],
    ['пакет @workspace/api', /@workspace\/api['"/]/],
    ['пакет @workspace/nest-api', /@workspace\/nest-api['"/]/],
    ['пакет @workspace/ai-api', /@workspace\/ai-api['"/]/],
    ['ключ Laravel', /ONLINE_API_KEY/],
];

const listSources = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        if (entry.isDirectory()) {
            return SKIP_DIRS.has(entry.name)
                ? []
                : listSources(path.join(dir, entry.name));
        }
        return SOURCE_FILE.test(entry.name) ? [path.join(dir, entry.name)] : [];
    });

describe('kpi-service не обращается к старым проектам', () => {
    const sources = listSources(APP_ROOT).map(file => ({
        file: path.relative(APP_ROOT, file),
        text: readFileSync(file, 'utf8'),
    }));

    it('список файлов непустой', () => {
        expect(sources.length).toBeGreaterThan(100);
    });

    it.each(LEGACY)('%s', (_name, pattern) => {
        expect(
            sources.filter(({ text }) => pattern.test(text)).map(s => s.file),
        ).toEqual([]);
    });
});
