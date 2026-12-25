import { describe, expect, it } from 'vitest';
import {
    WIDGET_FIELD_ERROR,
    WIDGET_NEXT_STEPS,
} from '../../consts/app-widgets.const';
import type { WidgetField } from '../../model';
import { appWidget } from './app-widget.fixture';
import {
    adminFields,
    fieldErrors,
    nextSteps,
    payloadFields,
    resetPayload,
    resetQuestion,
    samePlaces,
    savePayload,
    widgetValues,
    withoutFields,
} from './widget-form.view';

const widget = appWidget();
/** Название и места заданы в админке, адрес — в окружении сервера. */
const edited = appWidget({
    title: {
        value: 'Звонки',
        defaultValue: 'ОП Звонки',
        source: 'admin',
    },
    places: {
        value: ['LEFT_MENU'],
        defaultValue: ['CRM_DEAL_DETAIL_TAB', 'TASK_VIEW_TAB'],
        source: 'admin',
    },
});

const stepText = (field: WidgetField) =>
    WIDGET_NEXT_STEPS.find(step => step.field === field)?.text;

describe('widgetValues', () => {
    it('ввод важнее действующего, нетронутые поля — из свежих данных', () => {
        expect(widgetValues(widget, { title: 'Звонки' })).toEqual({
            title: 'Звонки',
            frontUrl: 'https://front.test/sales',
            places: ['CRM_DEAL_DETAIL_TAB', 'TASK_VIEW_TAB'],
        });
    });

    it('стёртое поле остаётся пустым, а не возвращает прежнее', () => {
        expect(widgetValues(widget, { title: '', places: [] })).toMatchObject({
            title: '',
            places: [],
        });
    });
});

describe('savePayload', () => {
    it('ничего не меняли — пустое тело', () => {
        expect(savePayload(widget, {})).toEqual({});
    });

    it('уходят только изменённые поля, без пробелов по краям', () => {
        expect(savePayload(widget, { title: ' Звонки ' })).toEqual({
            title: 'Звонки',
        });
        expect(
            savePayload(widget, {
                frontUrl: 'https://front.test/new',
                places: ['LEFT_MENU'],
            }),
        ).toEqual({
            frontUrl: 'https://front.test/new',
            places: ['LEFT_MENU'],
        });
    });

    it('вернули как было — не изменение', () => {
        expect(
            savePayload(widget, {
                title: 'ОП Звонки ',
                frontUrl: 'https://front.test/sales',
                places: ['CRM_DEAL_DETAIL_TAB', 'TASK_VIEW_TAB'],
            }),
        ).toEqual({});
    });

    it('другой порядок мест — не изменение', () => {
        expect(
            savePayload(widget, {
                places: ['TASK_VIEW_TAB', 'CRM_DEAL_DETAIL_TAB'],
            }),
        ).toEqual({});
    });
});

describe('samePlaces', () => {
    it('сравнивает состав, а не порядок', () => {
        expect(samePlaces(['A', 'B'], ['B', 'A'])).toBe(true);
        expect(samePlaces(['A'], ['A', 'B'])).toBe(false);
        expect(samePlaces(['A', 'C'], ['A', 'B'])).toBe(false);
        expect(samePlaces([], [])).toBe(true);
    });
});

describe('payloadFields', () => {
    it('`null` — тоже отправленное поле', () => {
        expect(payloadFields({ places: null, title: 'Звонки' })).toEqual([
            'title',
            'places',
        ]);
        expect(payloadFields({})).toEqual([]);
    });
});

describe('fieldErrors', () => {
    it('всё заполнено — без ошибок', () => {
        expect(fieldErrors(widgetValues(widget, {}))).toEqual({});
    });

    it('пустые поля и ни одного места', () => {
        expect(fieldErrors({ title: ' ', frontUrl: '', places: [] })).toEqual(
            WIDGET_FIELD_ERROR,
        );
    });
});

describe('возврат по умолчанию', () => {
    it('`null` — только в поля, заданные в админке', () => {
        expect(adminFields(edited)).toEqual(['title', 'places']);
        expect(resetPayload(edited)).toEqual({ title: null, places: null });
    });

    it('в админке ничего не задано — возвращать нечего', () => {
        expect(adminFields(widget)).toEqual([]);
        expect(resetPayload(widget)).toEqual({});
    });

    it('вопрос называет поля и значения, к которым они вернутся', () => {
        const question = resetQuestion(edited, code => `место ${code}`);

        expect(question).toContain('Название: ОП Звонки');
        expect(question).toContain(
            'Места встройки: место CRM_DEAL_DETAIL_TAB, место TASK_VIEW_TAB',
        );
        expect(question).not.toContain('Адрес фронта');
    });
});

describe('withoutFields', () => {
    it('сохранённые поля забываются, остальной ввод остаётся', () => {
        const draft = { title: 'Звонки', frontUrl: 'https://front.test/new' };

        expect(withoutFields(draft, ['title', 'places'])).toEqual({
            frontUrl: 'https://front.test/new',
        });
        expect(draft).toHaveProperty('title');
    });
});

describe('nextSteps', () => {
    it.each(['places', 'title', 'frontUrl'] as const)(
        'меняли %s — только своя подсказка',
        field => {
            expect(nextSteps([field])).toEqual([stepText(field)]);
        },
    );

    it('несколько полей — по одной подсказке на каждое, без повторов', () => {
        expect(nextSteps(['title', 'places', 'title'])).toEqual([
            stepText('places'),
            stepText('title'),
        ]);
    });

    it('не сохраняли — подсказок нет', () => {
        expect(nextSteps([])).toEqual([]);
    });
});
