import { describe, expect, it } from 'vitest';
import type {
    QuestionnaireDef,
    QuestionnaireItem,
} from '@/modules/entities/Questionnaire/model/questionnaire.type';
import { answerKey } from '@/modules/entities/Questionnaire/lib/answer-key';
import type { ChecklistEntityRows } from './checklist-values';
import { buildChecklistFieldViews } from './checklist-field-view';
import { groupChecklistFields } from './checklist-field-groups';
import {
    missingChecklistKeys,
    narrowChecklistsToPreflight,
} from './checklist-preflight';

/**
 * Чек-лист в окне «Осталось заполнить»: только вопросы, не закрытые при
 * открытии окна (снимок), и не закрытые сейчас. Уже отвеченные до окна
 * не показываются; закрытый в окне остаётся на месте.
 */
const ufKey = (code: string): string => `UF_CRM_${code.toUpperCase()}`;

const item = (code: string, isRequired: boolean): QuestionnaireItem => ({
    code,
    title: code,
    placeholder: null,
    hint: null,
    groupTitle: code === 'lpr' ? 'Компания' : 'Клиент',
    sort: ['who', 'ready', 'lpr', 'note'].indexOf(code) * 10,
    control: 'string',
    isRequired,
    requireChange: false,
    staleAfterDays: null,
    channel: 'crm',
    dtoPath: null,
    target: { mode: 'auto', entity: null },
    smart: null,
    isNative: false,
    field: { name: ufKey(code), type: 'string' },
    legacyFieldCode: null,
    options: [],
});

const ITEMS = [
    item('who', true),
    item('ready', true),
    item('lpr', true),
    item('note', false),
];

const DEF: QuestionnaireDef = {
    code: 'call',
    title: 'Вопросы звонка',
    hint: null,
    purpose: 'report',
    presentation: 'inline',
    place: 'report',
    persist: 'onChange',
    conditions: [{ kind: 'always', values: [] }],
    configKey: null,
    legacyChecklistId: null,
    sort: 10,
    items: ITEMS,
};

const ROWS: ChecklistEntityRows = {
    company: null,
    deal: ITEMS.reduce<Record<string, unknown>>(
        (row, current) => ({ ...row, [ufKey(current.code)]: '' }),
        { ID: '10' },
    ),
    lead: null,
};

/** Чек-лист карточки, где отвечены вопросы `answered`. */
const checklistWith = (answered: readonly string[]) => {
    const fields = buildChecklistFieldViews(DEF, {
        portal: null,
        rows: ROWS,
        saved: Object.fromEntries(
            answered.map(code => [answerKey(DEF.code, code), 'да']),
        ),
        drafts: {},
        savingKeys: {},
        baseline: {},
        onChange: () => undefined,
        onClear: () => undefined,
    });
    return { def: DEF, fields, groups: groupChecklistFields(fields) };
};

const codesOf = (checklists: ReturnType<typeof checklistWith>[]) =>
    checklists.map(checklist =>
        checklist.fields.map(field => field.def.code),
    );

describe('чек-лист в окне «Осталось заполнить»', () => {
    it('снимок — ключи не закрытых обязательных вопросов', () => {
        const keys = missingChecklistKeys([checklistWith(['who'])]);

        expect([...keys].sort()).toEqual(
            [answerKey('call', 'lpr'), answerKey('call', 'ready')].sort(),
        );
    });

    it('отвеченные до окна и необязательные не показываются', () => {
        const atOpen = missingChecklistKeys([checklistWith(['who'])]);

        expect(
            codesOf(
                narrowChecklistsToPreflight([checklistWith(['who'])], atOpen),
            ),
        ).toEqual([['ready', 'lpr']]);
    });

    it('закрытый в окне вопрос остаётся на месте', () => {
        const atOpen = missingChecklistKeys([checklistWith(['who'])]);
        const afterAnswer = checklistWith(['who', 'ready']);

        expect(
            codesOf(narrowChecklistsToPreflight([afterAnswer], atOpen)),
        ).toEqual([['ready', 'lpr']]);
    });

    it('секции пересобраны по оставшимся вопросам', () => {
        const atOpen = missingChecklistKeys([checklistWith(['who', 'ready'])]);
        const [narrowed] = narrowChecklistsToPreflight(
            [checklistWith(['who', 'ready'])],
            atOpen,
        );

        expect(narrowed?.groups.map(group => group.title)).toEqual([
            'Компания',
        ]);
    });

    it('не закрытый сейчас вопрос виден, даже если его нет в снимке', () => {
        // Окно не вправе требовать то, чего в нём не видно.
        expect(
            codesOf(
                narrowChecklistsToPreflight(
                    [checklistWith(['who', 'ready'])],
                    new Set<string>(),
                ),
            ),
        ).toEqual([['lpr']]);
    });

    it('показывать нечего — чек-листа в окне нет', () => {
        const all = checklistWith(['who', 'ready', 'lpr']);

        expect(
            narrowChecklistsToPreflight([all], missingChecklistKeys([all])),
        ).toEqual([]);
    });
});
