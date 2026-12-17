import {
    createElement,
    isValidElement,
    type ReactElement,
    type ReactNode,
} from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from '@workspace/ui/components/checkbox';
import {
    initialCommonNormDraft,
    replacedRows,
    stayRows,
} from '../../lib/plan-common-norm-form.util';
import { PLAN_COMMON_NORM_TEXT } from '../../lib/plan-norms-now.texts';
import type {
    PlanCommonNormPreview as PreviewData,
    PlanNorm,
} from '../../model/plans-by-day.types';
import { PlanCommonNormForm } from '../by-day/PlanCommonNormForm';
import { PlanCommonNormPreview } from '../by-day/PlanCommonNormPreview';
import { PlanCommonNormReplacedList } from '../by-day/PlanCommonNormReplacedList';
import { PlanCommonNormStaysList } from '../by-day/PlanCommonNormStaysList';

/*
 * «Одна норма для всех»: форма (показатель заполнен, «все сотрудники»,
 * значение, срок, «действует с» — 1-е число месяца, не раньше 02.01.2000)
 * и под ней предпросмотр: «С 01.12.2026 эта норма заменит личные нормы:»
 * с галочкой «оставить исключением», «Останутся своими нормами:» с
 * «удалить» у будущих и «Получат план с 01.12.2026: …».
 */

const T = PLAN_COMMON_NORM_TEXT;
const NAMES: Record<number, string> = {
    25: 'Елена Буслаева',
    31: 'Аида Асанова',
    40: 'Ольга Ворсина',
    50: 'Анастасия Агеева',
};
const employeeName = (userId: number | null): string =>
    userId === null ? 'Все сотрудники' : (NAMES[userId] ?? `№${userId}`);

const norm = (userId: number, patch: Partial<PlanNorm> = {}): PlanNorm => ({
    id: `n${userId}`,
    userId,
    code: 'presentations_done',
    periodUnit: 'month',
    value: 30,
    validFrom: '2000-01-01',
    status: 'active',
    createdBy: null,
    createdAt: null,
    ...patch,
});

const SAME_DAY = norm(40, {
    id: 'same-40',
    value: 25,
    validFrom: '2026-12-01',
});
const FUTURE = norm(31, {
    id: 'future-31',
    value: 35,
    validFrom: '2027-02-01',
    status: 'future',
});

const PREVIEW: PreviewData = {
    validFrom: '2026-12-01',
    replaced: [norm(25), norm(31, { value: 20 })],
    othersReplaced: 3,
    staysPersonal: [SAME_DAY, FUTURE],
    newPlanUserIds: [50],
};

const previewProps = (patch: Partial<{ keep: number[] }> = {}) => ({
    status: 'ready' as const,
    preview: PREVIEW,
    error: null,
    keep: [31],
    remove: [],
    employeeName,
    onToggleKeep: vi.fn(),
    onToggleRemove: vi.fn(),
    onRetry: vi.fn(),
    ...patch,
});

const formProps = (patch: Record<string, unknown> = {}) => ({
    indicatorName: 'Презентации',
    draft: initialCommonNormDraft('2026-12-17'),
    onPatch: () => undefined,
    preview: null,
    dateError: null,
    error: null,
    busy: false,
    onSubmit: () => undefined,
    onCancel: () => undefined,
    ...patch,
});

const elementsOf = (node: ReactNode): ReactElement[] => {
    if (Array.isArray(node)) return node.flatMap(elementsOf);
    if (!isValidElement(node)) return [];
    const { children } = node.props as { children?: ReactNode };
    return [node, ...elementsOf(children)];
};

const checkboxesOf = (tree: ReactNode) =>
    elementsOf(tree)
        .filter(element => element.type === Checkbox)
        .map(
            box =>
                box.props as {
                    checked: boolean;
                    onCheckedChange: () => void;
                },
        );

describe('форма «Одна норма для всех»', () => {
    it('показатель в заголовке, «все сотрудники», дата — 1-е число месяца, не раньше 02.01.2000, кнопка применения', () => {
        const html = renderToStaticMarkup(
            createElement(PlanCommonNormForm, formProps()),
        );

        expect(html).toContain(T.title('Презентации'));
        expect(html).toContain(T.who);
        expect(html).toContain('value="2026-12-01"');
        expect(html).toContain('min="2000-01-02"');
        expect(html).toContain(T.submit);
    });

    it('дата «всегда» — текст почему вместо предпросмотра, без повтора той же ошибки', () => {
        const html = renderToStaticMarkup(
            createElement(
                PlanCommonNormForm,
                formProps({
                    preview: createElement('p', null, 'предпросмотр'),
                    dateError: T.beginningDate,
                    error: T.beginningDate,
                }),
            ),
        );

        expect(html.split(T.beginningDate).length - 1).toBe(1);
        expect(html).not.toContain('предпросмотр');
    });
});

describe('предпросмотр', () => {
    it('заменит — с датой, прежней нормой и галочками; остальные — числом; останутся своими; получат план', () => {
        const html = renderToStaticMarkup(
            createElement(PlanCommonNormPreview, previewProps()),
        );

        expect(html).toContain(T.previewTitle('01.12.2026'));
        expect(html).toContain('Елена Буслаева');
        expect(html).toContain('30 в месяц, всегда');
        expect(html).toContain('20 в месяц, всегда');
        expect(html).toContain(`aria-label="${T.keepAria('Аида Асанова')}"`);
        expect(html).toContain(T.others(3));
        expect(html).toContain(T.staysTitle);
        expect(html).toContain('25 в месяц, с 01.12.2026');
        expect(html).toContain('35 в месяц, с 01.02.2027');
        expect(html).toContain(
            `aria-label="${T.removeAria('Аида Асанова', '01.02.2027')}"`,
        );
        // Две «оставить исключением» и одна «удалить» (только у будущей).
        expect(html.split('role="checkbox"').length - 1).toBe(3);
        expect(html).toContain('Получат план с 01.12.2026: Анастасия Агеева');
    });

    it('исключения: отмеченные — checked; галочка переключает сотрудника', () => {
        const onToggle = vi.fn();
        const boxes = checkboxesOf(
            PlanCommonNormReplacedList({
                date: '01.12.2026',
                rows: replacedRows(PREVIEW),
                keep: [31],
                employeeName,
                onToggle,
            }),
        );

        expect(boxes.map(item => item.checked)).toEqual([false, true]);
        boxes[0]?.onCheckedChange();
        expect(onToggle).toHaveBeenCalledWith(25);
    });

    it('«удалить» — только у будущей; галочка отмечает её id', () => {
        const onToggle = vi.fn();
        const boxes = checkboxesOf(
            PlanCommonNormStaysList({
                rows: stayRows(PREVIEW),
                remove: [],
                employeeName,
                onToggle,
            }),
        );

        expect(boxes).toHaveLength(1);
        boxes[0]?.onCheckedChange();
        expect(onToggle).toHaveBeenCalledWith('future-31');
        expect(
            PlanCommonNormStaysList({
                rows: [],
                remove: [],
                employeeName,
                onToggle,
            }),
        ).toBeNull();
    });

    it('заменять некого и никто не остаётся своим — так и пишем, без галочек и «Останутся»', () => {
        const none = renderToStaticMarkup(
            createElement(PlanCommonNormPreview, {
                ...previewProps(),
                preview: {
                    validFrom: '2026-12-01',
                    replaced: [],
                    othersReplaced: 0,
                    staysPersonal: [],
                    newPlanUserIds: [],
                },
            }),
        );
        expect(none).toContain(T.previewNone('01.12.2026'));
        expect(none).not.toContain('role="checkbox"');
        expect(none).not.toContain(T.staysTitle);
        expect(none).not.toContain('Получат план');
    });

    it('идёт проверка — свой текст; не удалась — текст сервера и «проверить ещё раз»', () => {
        const loading = renderToStaticMarkup(
            createElement(PlanCommonNormPreview, {
                ...previewProps(),
                status: 'loading',
            }),
        );
        expect(loading).toContain(T.previewLoading);

        const refused = renderToStaticMarkup(
            createElement(PlanCommonNormPreview, {
                ...previewProps(),
                status: 'error',
                preview: null,
                error: 'Норму «для всех» задаёт тот, кто видит всех',
            }),
        );
        expect(refused).toContain('Норму «для всех» задаёт тот, кто видит всех');
        expect(refused).not.toContain(T.previewFailed);

        const failed = previewProps();
        const tree = PlanCommonNormPreview({ ...failed, status: 'error' });
        expect(renderToStaticMarkup(tree)).toContain(T.previewFailed);
        const retry = elementsOf(tree).find(
            element =>
                (element.props as { children?: ReactNode }).children ===
                T.previewRetry,
        );
        (retry?.props as { onClick?: () => void }).onClick?.();
        expect(failed.onRetry).toHaveBeenCalled();
    });
});
