import { describe, expect, it } from 'vitest';
import { buildHeaderNav } from './build-header-nav';

/** Открытые раздел и подраздел — названиями. */
const openAt = (pathname: string | null): string[] =>
    buildHeaderNav(pathname)
        .filter(section => section.open)
        .flatMap(section => [
            section.title,
            ...section.items.filter(item => item.open).map(item => item.title),
        ]);

describe('buildHeaderNav', () => {
    it('шесть разделов с подразделами по порядку', () => {
        expect(
            buildHeaderNav('/dashboard').map(({ title, items }) => [
                title,
                items.map(item => item.title),
            ]),
        ).toEqual([
            ['Главная', ['Главная']],
            ['Клиенты', ['Подключение', 'Клиенты', 'Порталы', 'Поддержка']],
            ['КП и каталог', ['Конструктор', 'Гарант', 'КП на год']],
            ['AI', ['AI-аналитика', 'База знаний AI']],
            ['Наблюдение', ['Статистика', 'События', 'Журналы', 'База данных']],
            [
                'Настройки',
                [
                    'Настройки April',
                    'Почта',
                    'Google-таблицы KPI',
                    'Хуки',
                    'Сайт',
                ],
            ],
        ]);
    });

    it('раздел из одной страницы — ссылка, остальные — меню', () => {
        expect(buildHeaderNav('/dashboard').map(({ href }) => href)).toEqual([
            '/dashboard',
            null,
            null,
            null,
            null,
            null,
        ]);
    });

    it.each([
        ['/dashboard', 'Главная', 'Главная'],
        ['/connect/new', 'Клиенты', 'Подключение'],
        ['/connect/portal/42', 'Клиенты', 'Подключение'],
        ['/marketplace/secrets', 'Клиенты', 'Подключение'],
        ['/client/7/edit', 'Клиенты', 'Клиенты'],
        ['/portal/list', 'Клиенты', 'Порталы'],
        ['/portal/42/garant/measures', 'Клиенты', 'Порталы'],
        ['/portal/42/statistics/ai', 'Клиенты', 'Порталы'],
        ['/garant/measures/7', 'КП и каталог', 'Гарант'],
        ['/ai-analytics/guide', 'AI', 'AI-аналитика'],
        ['/statistics/ai', 'Наблюдение', 'Статистика'],
        ['/settings', 'Настройки', 'Настройки April'],
        ['/settings/mail', 'Настройки', 'Почта'],
        ['/hooks/lead-to-work', 'Настройки', 'Хуки'],
    ])('%s — открыт только «%s» → «%s»', (pathname, section, item) => {
        expect(openAt(pathname)).toEqual([section, item]);
    });

    it('адрес не из меню — не открыто ничего', () => {
        expect(openAt('/no-such-page')).toEqual([]);
        expect(openAt(null)).toEqual([]);
    });
});
