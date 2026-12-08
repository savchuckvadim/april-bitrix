import { describe, expect, it } from 'vitest';
import { PREFLIGHT_ITEMS, type PreflightItemKind } from './send-preflight';
import {
    groupPreflightItems,
    preflightDialogLayout,
    PREFLIGHT_ORDER,
    PREFLIGHT_SECTIONS,
} from './send-preflight-sections';

/**
 * Окно «Осталось заполнить» разбито на разделы (03.12.2026): планирование,
 * отчёт с чек-листом, всё остальное перед отправкой. Раздел пункта задаёт
 * реестр, а не вёрстка; пустой раздел не рисуется.
 */
const items = (...kinds: PreflightItemKind[]) =>
    kinds.map(kind => PREFLIGHT_ITEMS[kind]);

const layout = (...kinds: PreflightItemKind[]) =>
    groupPreflightItems(items(...kinds)).map(section => ({
        title: section.title,
        kinds: section.items.map(item => item.kind),
    }));

describe('раскладка окна по разделам', () => {
    it('разделы по порядку, пункты по своим разделам', () => {
        expect(
            layout(
                'comment',
                'planName',
                'planType',
                'planDeadline',
                'postFailDate',
                'notCaType',
                'planChecklist',
                'presentationReport',
                'blocked',
                'leadMarks',
                'companyColor',
            ),
        ).toEqual([
            {
                title: 'Планирование',
                kinds: [
                    'planType',
                    'planName',
                    'planDeadline',
                    'postFailDate',
                    'notCaType',
                ],
            },
            {
                title: 'Отчёт и чек-лист',
                kinds: ['presentationReport', 'planChecklist'],
            },
            {
                title: 'Ещё перед отправкой',
                kinds: ['comment', 'leadMarks', 'companyColor', 'blocked'],
            },
        ]);
    });

    it('пустой раздел не рисуется', () => {
        expect(layout('presentationReport')).toEqual([
            { title: 'Отчёт и чек-лист', kinds: ['presentationReport'] },
        ]);
        expect(layout('comment', 'planType')).toEqual([
            { title: 'Планирование', kinds: ['planType'] },
            { title: 'Ещё перед отправкой', kinds: ['comment'] },
        ]);
    });

    it('порядок внутри раздела — по реестру, а не по порядку прихода', () => {
        expect(layout('planChecklist', 'presentationReport')).toEqual([
            {
                title: 'Отчёт и чек-лист',
                kinds: ['presentationReport', 'planChecklist'],
            },
        ]);
    });

    it('нет пунктов — нет разделов', () => {
        expect(groupPreflightItems([])).toEqual([]);
    });

    it('у каждого пункта реестра есть раздел и место в порядке', () => {
        const kinds = Object.keys(PREFLIGHT_ITEMS) as PreflightItemKind[];
        const sections = new Set(PREFLIGHT_SECTIONS.map(section => section.id));

        expect([...PREFLIGHT_ORDER].sort()).toEqual([...kinds].sort());
        for (const kind of kinds) {
            expect(sections.has(PREFLIGHT_ITEMS[kind].section)).toBe(true);
            expect(PREFLIGHT_ITEMS[kind].kind).toBe(kind);
        }
    });

    it('название следующего дела подписано иначе, чем пункт отчёта', () => {
        expect(PREFLIGHT_ITEMS.planName.label).toBe('Название следующего дела');
    });
});

/*
 * Разделы — колонками рядом (04.12.2026): окну нужна ширина под них, одна
 * колонка остаётся узким окном, как было.
 */
describe('колонки и ширина окна', () => {
    const layoutOf = (...kinds: PreflightItemKind[]) =>
        preflightDialogLayout(groupPreflightItems(items(...kinds)));

    it('один непустой раздел — одна колонка, узкое окно', () => {
        expect(layoutOf('planName', 'planType')).toEqual({
            columns: 1,
            size: 'sm',
            wideSection: null,
        });
    });

    it('два непустых раздела — две колонки, окно lg', () => {
        expect(layoutOf('planName', 'comment')).toEqual({
            columns: 2,
            size: 'lg',
            wideSection: null,
        });
    });

    it('три непустых раздела — три колонки, окно xl', () => {
        expect(
            layoutOf('planName', 'presentationReport', 'companyColor'),
        ).toEqual({ columns: 3, size: 'xl', wideSection: null });
    });

    it('пустые разделы не считаются', () => {
        const sections = PREFLIGHT_SECTIONS.map(section => ({
            ...section,
            items: section.id === 'report' ? items('planChecklist') : [],
        }));

        expect(preflightDialogLayout(sections)).toEqual({
            columns: 1,
            size: 'sm',
            wideSection: null,
        });
    });

    it('разделов ещё нет — как у одного: узкое окно', () => {
        expect(preflightDialogLayout([])).toEqual({
            columns: 1,
            size: 'sm',
            wideSection: null,
        });
    });

    /*
     * Отчёт о презентации — много своих полей (08.12.2026: «колбаса»):
     * его разделу лишняя колонка, окно шире.
     */
    it('только отчёт о презентации — окно lg, раздел на две колонки', () => {
        expect(layoutOf('presentationReport')).toEqual({
            columns: 2,
            size: 'lg',
            wideSection: 'report',
        });
    });

    it('планирование и отчёт о презентации — окно xl, отчёт на две колонки', () => {
        expect(layoutOf('planType', 'presentationReport')).toEqual({
            columns: 3,
            size: 'xl',
            wideSection: 'report',
        });
    });

    it('три раздела с отчётом — колонок не больше трёх, растягивать некуда', () => {
        expect(
            layoutOf('planName', 'presentationReport', 'companyColor'),
        ).toEqual({ columns: 3, size: 'xl', wideSection: null });
    });
});
