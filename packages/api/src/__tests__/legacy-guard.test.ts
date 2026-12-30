import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LEGACY_EXCEPTIONS } from './legacy-allowlist';
import { findLegacyHits, isLegacyLine } from './legacy-scan';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

/** Поиск идёт по всему репозиторию: на занятой машине это дольше 5 секунд. */
const SCAN_TIMEOUT_MS = 60_000;

const isAllowed = (file: string): boolean =>
    LEGACY_EXCEPTIONS.some(({ path }) =>
        path.endsWith('/') ? file.startsWith(path) : file === path,
    );

describe('старые серверы не возвращаются в код', () => {
    it(
        'обращения есть только в согласованных местах',
        () => {
            const unexpected = findLegacyHits(ROOT)
                .filter(({ file }) => !isAllowed(file))
                .map(({ file, line, text }) => `${file}:${line} ${text}`);

            expect(unexpected).toEqual([]);
        },
        SCAN_TIMEOUT_MS,
    );

    it('конструктор исключается по файлам, целой папкой — нет', () => {
        const folders = LEGACY_EXCEPTIONS.map(({ path }) => path).filter(
            path => path.startsWith('apps/konstructor/') && path.endsWith('/'),
        );

        expect(folders).toEqual([]);
    });

    it.each([
        "const url = 'https://back.april-app.ru/api';",
        "const url = 'https://garant-app.ru/api';",
        "await fetch('https://april-hook.ru/api/full');",
        "await fetch('https://april-app.ru/api/cold');",
        'const hook = `https://april-app.ru/api`;',
        "import { backAPI } from '@workspace/api';",
        "import { getAuth } from '@workspace/nest-api';",
    ])('замечает %s', line => {
        expect(isLegacyLine(line)).toBe(true);
    });

    it.each([
        "const logs = 'https://log.back.april-app.ru';",
        "const api = 'https://api.kpi-sales.april-app.ru/';",
        "const mail = 'support@april-app.ru';",
        "const cookieDomain = '.april-app.ru';",
        "import { getFrontPortal } from '@workspace/nest-event-sales-api';",
        '// раньше ходили на back.april-app.ru',
        ' * Заменяет garant-app.ru/api/konstructor',
    ])('не путает с новым или с комментарием: %s', line => {
        expect(isLegacyLine(line)).toBe(false);
    });
});
