import { describe, expect, it } from 'vitest';
import type { DigestRecord, DigestTaskRow, DigestTasksCounters } from '@/modules/entities/digest';
import {
    DRILL_PAGE_SIZE,
    clampPage,
    drillCountText,
    filterByQuery,
    normalizeQuery,
    pageCountOf,
    pageItems,
} from '../drill-list.util';
import { buildDrillRecordViews, recordMomentLabel } from '../drill-records.util';
import {
    buildDrillTaskViews,
    isDrillPartValue,
    partOfValue,
    partOptionLabel,
    taskLoadErrorText,
    taskPartOptions,
} from '../drill-tasks.util';
import { drillTitle } from '../drill-screen.util';

const DAY = '2026-12-11';

const tasks: DigestTasksCounters = {
    morning: { total: 20, night: 2 },
    ever: { total: 127, morning: 20, addedCreated: 101, addedMovedIn: 5, beforeStart: 1, movedAway: 11 },
    now: { total: 116, closedInDay: 90, closedLater: 4, open: 22 },
    closed: { total: 962, inDay: 249, overdue: 554, future: 150, noDeadline: 9 },
};

describe('список: поиск, страницы, число строк', () => {
    it('поиск без регистра по готовому тексту строки', () => {
        const items = [{ searchText: 'холодный обзвон ромашка' }, { searchText: 'встреча' }];
        expect(filterByQuery(items, normalizeQuery('  РОМАШ '))).toHaveLength(1);
        expect(filterByQuery(items, '')).toHaveLength(2);
    });

    it('страницы по 50, номер в границах', () => {
        expect(DRILL_PAGE_SIZE).toBe(50);
        const items = Array.from({ length: 120 }, (_, index) => index);
        expect(pageCountOf(120)).toBe(3);
        expect(pageCountOf(0)).toBe(1);
        expect(pageItems(items, 3)).toEqual(items.slice(100));
        expect(clampPage(9, 120)).toBe(3);
        expect(clampPage(0, 120)).toBe(1);
    });

    it('строка с числом строк', () => {
        const base = { unit: 'Задач', total: 127, loaded: 127, found: 127, query: '', loading: false };
        expect(drillCountText(base)).toBe('Задач: 127');
        expect(drillCountText({ ...base, query: 'ром', found: 3 })).toBe('Найдено: 3 из 127');
        expect(drillCountText({ ...base, loaded: 100, loading: true })).toBe(
            'Задач: 127 · загружено 100 из 127…',
        );
    });
});

describe('записи KPI: строки экрана', () => {
    const record: DigestRecord = {
        id: '55',
        userId: 7,
        typeCode: 'xo',
        typeName: null,
        actionCode: 'pound',
        actionName: null,
        eventDate: `${DAY} 10:15:00`,
        planDate: '2026-12-14 11:00:00',
        resultCode: null,
        noresultReason: 'busy',
        comment: 'Перезвонить после обеда',
        name: 'ООО «Ромашка»',
        crmRefs: ['D_10'],
        companyId: 7,
    };
    const names = {
        types: { xo: 'Холодный звонок' },
        actions: { pound: 'Перенос' },
        reasons: { busy: 'Занято' },
    };

    it('время, тип, действие, причина, «на когда», ссылки', () => {
        const [view] = buildDrillRecordViews([record], names, {
            domain: 'example.bitrix24.ru',
            listId: '31',
            date: DAY,
        });
        expect(view).toMatchObject({
            time: '10:15',
            type: 'Холодный звонок',
            action: 'Перенос',
            reason: 'Занято',
            planDate: '14.12 11:00',
            title: 'ООО «Ромашка»',
            href: 'https://example.bitrix24.ru/company/lists/31/element/0/55/?list_section_id=',
        });
        expect(view!.crm.map(link => link.kind)).toEqual(['company', 'deal']);
        expect(view!.searchText).toContain('перезвонить');
    });

    it('момент записи другого дня — с датой', () => {
        expect(recordMomentLabel('2026-12-10 18:40:00', DAY)).toBe('10.12 18:40');
        expect(recordMomentLabel(null, DAY)).toBe('—');
    });
});

describe('задачи: разбивка колонки и строки', () => {
    it('переключатели «Хоть раз» с числами из счётчиков', () => {
        const options = taskPartOptions('ever', tasks);
        expect(options.map(option => option.value)).toEqual([
            'all',
            'ever:morning',
            'ever:addedCreated',
            'ever:addedMovedIn',
            'ever:beforeStart',
            'ever:movedAway',
        ]);
        expect(partOptionLabel(options[0]!)).toBe('Все · 127');
        expect(partOptionLabel(options[2]!)).toBe('Поставлены днём · 101');
    });

    it('«Закрыто» и «С утра» до начала дня', () => {
        expect(taskPartOptions('closed', tasks).find(o => o.value === 'closed:overdue')?.count).toBe(554);
        const morning = taskPartOptions('morning', { ...tasks, morning: null });
        expect(morning.every(option => option.count === null)).toBe(true);
        expect(partOptionLabel(morning[0]!)).toBe('Все');
    });

    it('«Все» уходит без part, часть — как есть; чужие строки отсеиваются', () => {
        expect(partOfValue('all')).toBeUndefined();
        expect(partOfValue('now:open')).toBe('now:open');
        expect(isDrillPartValue('closed:future')).toBe(true);
        expect(isDrillPartValue('closed:всё')).toBe(false);
    });

    it('строка задачи: сроки, закрытие, клиент', () => {
        const row: DigestTaskRow = {
            id: 829633,
            title: '',
            url: 'https://example.bitrix24.ru/company/personal/user/7/tasks/task/view/829633/',
            responsibleId: 7,
            createdAt: new Date(2026, 11, 4, 12, 51).toISOString(),
            deadlineNow: null,
            deadlineAtStart: new Date(2026, 11, 11, 12, 0).toISOString(),
            closedAt: null,
            closed: false,
            flags: { morning: true, morningNight: false, ever: true, movedAway: true, now: false, closed: false },
            everKind: 'morning',
            nowKind: null,
            closedKind: null,
            crm: ['C_306773'],
        };
        const [view] = buildDrillTaskViews([row], DAY);
        expect(view).toMatchObject({
            title: 'Задача №829633',
            deadlineNow: 'без срока',
            deadlineAtStart: '12:00',
            createdAt: '04.12 12:51',
            closedAt: 'открыта',
        });
        expect(view!.crm[0]?.kind).toBe('contact');
    });

    it('ошибка: русское объяснение бэка — как есть, иначе общий текст', () => {
        expect(
            taskLoadErrorText({ response: { data: { message: 'Задачи в дайджесте выключены' } } }),
        ).toBe('Задачи в дайджесте выключены');
        expect(taskLoadErrorText(new Error('Request failed with status code 500'))).toBe(
            'Не удалось загрузить задачи. Попробуйте ещё раз.',
        );
        expect(taskLoadErrorText(null)).toBe('Не удалось загрузить задачи. Попробуйте ещё раз.');
    });
});

describe('заголовок экрана', () => {
    it('сотрудник · показатель · день', () => {
        expect(drillTitle('Корчагина Анна', 'tasksEver', DAY)).toMatch(
            /^Корчагина Анна · Задачи на день хоть раз · .+11 декабря 2026$/,
        );
    });
});
