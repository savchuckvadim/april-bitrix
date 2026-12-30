import { execFileSync } from 'node:child_process';

/** Строка кода, которая обращается к старому серверу. */
export interface LegacyHit {
    file: string;
    line: number;
    text: string;
}

/**
 * Старые серверы: Laravel, hook, единый NestJS, Python-сервис звонков,
 * AI-помощник, старые фронты. `log.back.april-app.ru` — это Grafana, поэтому
 * перед именем не должно быть точки. Hook жил на самом `april-app.ru`, без
 * приставки; у новых адресов приставка есть всегда, почта на этом домене —
 * не обращение.
 */
const LEGACY_HOST =
    /(?<![\w.-])(?:back|event|helper|front)\.april-app\.ru|(?:garant-app|april-online|april-hook)\.ru|(?<![\w.@-])april-app\.ru/;

/** Клиенты старых серверов: адрес спрятан внутри них. */
const LEGACY_CLIENT =
    /@workspace\/(?:nest-api|ai-api)\b|nest-api\/src\/|\b(?:backAPI|hookAPI|hookURL|onlineAPI|onlineGeneralAPI|onlineURL|eventServiceAPI)\b/;

const COMMENT_LINE = /^\s*(?:\/\/|\/?\*|#|\{\/\*|<!--)/;

/** Обращение ли это к старому серверу; комментарии не считаются. */
export const isLegacyLine = (text: string): boolean =>
    !COMMENT_LINE.test(text) &&
    (LEGACY_HOST.test(text) || LEGACY_CLIENT.test(text));

/** Грубый отбор для git grep: точный разбор делает isLegacyLine. */
const CANDIDATES = [
    'april-app.ru',
    'garant-app.ru',
    'april-online.ru',
    'april-hook.ru',
    'nest-api',
    'ai-api',
    'backAPI',
    'hookAPI',
    'hookURL',
    'online',
    'eventServiceAPI',
];

/** Документы, файл зависимостей и сам тест обращениями не считаются. */
const SKIPPED = [
    ':!*.md',
    ':!pnpm-lock.yaml',
    ':!packages/*/src/generated/*',
    ':!packages/api/src/__tests__/*',
    ':!apps/*/__tests__/no-legacy.test.ts',
];

/** Все обращения к старым серверам в отслеживаемых и новых файлах. */
export const findLegacyHits = (root: string): LegacyHit[] =>
    execFileSync(
        'git',
        [
            'grep',
            '--untracked',
            '-nIF',
            ...CANDIDATES.flatMap(word => ['-e', word]),
            '--',
            '.',
            ...SKIPPED,
        ],
        { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
    )
        .split(/\r?\n/)
        .flatMap((row): LegacyHit[] => {
            const match = /^(.+?):(\d+):(.*)$/.exec(row);
            if (!match || !isLegacyLine(match[3] ?? '')) return [];
            return [
                {
                    file: match[1] ?? '',
                    line: Number(match[2]),
                    text: (match[3] ?? '').trim(),
                },
            ];
        });
