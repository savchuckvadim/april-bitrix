import { describe, expect, it } from 'vitest';
import { PREFLIGHT_ITEMS, type PreflightItemKind } from './send-preflight';
import {
    groupPreflightItems,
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
});
