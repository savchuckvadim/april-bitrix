import { describe, expect, it } from 'vitest';
import type { PortalViewIndicator } from '@/modules/feature/portal-view';
import { BREAKDOWNS_TEXT } from '../../consts/report-settings-breakdowns.texts';
import {
    clientTypeSplitViews,
    tagColumnRowViews,
    type BreakdownsCatalog,
} from '../report-settings-breakdown-rows';
import { addTagColumn, setTagIndicator } from '../report-settings-breakdowns';
import { formFromView } from '../report-settings-form';
import { setLabel } from '../report-settings-indicators';
import { portalView } from './report-settings-indicators.fixtures';

/*
 * Строки карточек подколонок: названия показателей — свои из формы, иначе
 * из каталога; признак без названия у портала и показатель вне каталога —
 * без кодов («… без названия»).
 */

const event = (code: string, name: string): PortalViewIndicator => ({
    key: `ev:${code}`,
    group: 'events',
    name,
    factKey: null,
});

const CATALOG: BreakdownsCatalog = {
    indicators: [event('call_done', 'Звонок'), event('presentation_done', 'Презентация')],
    tags: [
        { code: 'taken_to_work', title: 'Взят в работу' },
        { code: 'law_forum', title: 'Юрфорум' },
    ],
    breakdownBases: ['call_done', 'presentation_done'],
};

describe('строки признаков', () => {
    it('выбор признака: свой и свободные; показатели — базы с отметками', () => {
        const form = formFromView(
            portalView({ tagColumns: [{ tag: 'taken_to_work', indicators: ['call_done'] }] }),
        );
        const [row] = tagColumnRowViews(form, CATALOG);
        expect(row?.title).toBe('Взят в работу');
        expect(row?.tagOptions).toEqual([
            { value: 'taken_to_work', label: 'Взят в работу' },
            { value: 'law_forum', label: 'Юрфорум' },
        ]);
        expect(row?.indicators).toEqual([
            { code: 'call_done', name: 'Звонок', selected: true },
            { code: 'presentation_done', name: 'Презентация', selected: false },
        ]);
    });

    it('признак, которого нет у портала, и показатель вне каталога — без кодов', () => {
        const form = formFromView(
            portalView({ tagColumns: [{ tag: 'gone_tag', indicators: ['gone_indicator'] }] }),
        );
        const [row] = tagColumnRowViews(form, CATALOG);
        expect(row?.title).toBe(BREAKDOWNS_TEXT.unnamedTag);
        expect(row?.tagOptions[0]).toEqual({ value: 'gone_tag', label: BREAKDOWNS_TEXT.unnamedTag });
        expect(row?.indicators.at(-1)).toEqual({
            code: 'gone_indicator',
            name: BREAKDOWNS_TEXT.unnamedIndicator,
            selected: true,
        });
    });

    it('своё название показателя из формы действует сразу', () => {
        const form = setLabel(
            formFromView(portalView({ tagColumns: [{ tag: 'law_forum', indicators: ['call_done'] }] })),
            'ev:call_done',
            'Дозвон',
        );
        expect(tagColumnRowViews(form, CATALOG)[0]?.indicators[0]?.name).toBe('Дозвон');
    });
});

describe('варианты разреза по типу клиента', () => {
    it('показатели, затем подколонки признаков из формы с названием «в т. ч.»', () => {
        const form = setTagIndicator(
            addTagColumn(formFromView(portalView({ clientTypeSplit: ['call_done'] })), CATALOG.tags),
            'taken_to_work',
            'call_done',
            true,
        );
        expect(clientTypeSplitViews(form, CATALOG)).toEqual([
            { code: 'call_done', name: 'Звонок', selected: true },
            { code: 'presentation_done', name: 'Презентация', selected: false },
            {
                code: 'call_done__tag__taken_to_work',
                name: 'Звонок в т. ч. Взят в работу',
                selected: false,
            },
        ]);
    });

    it('признак без отмеченных показателей подколонок не даёт', () => {
        const form = addTagColumn(formFromView(portalView()), CATALOG.tags);
        expect(clientTypeSplitViews(form, CATALOG).map(item => item.code)).toEqual([
            'call_done',
            'presentation_done',
        ]);
    });

    it('выбранное раньше, чего в форме нет, остаётся в списке, чтобы его снять', () => {
        const form = formFromView(portalView({ clientTypeSplit: ['ev_offer_act_send'] }));
        expect(clientTypeSplitViews(form, CATALOG).at(-1)).toEqual({
            code: 'ev_offer_act_send',
            name: BREAKDOWNS_TEXT.unnamedIndicator,
            selected: true,
        });
    });
});
