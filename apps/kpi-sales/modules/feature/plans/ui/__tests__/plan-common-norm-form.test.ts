import {
    createElement,
    isValidElement,
    type ReactElement,
    type ReactNode,
} from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from '@workspace/ui/components/checkbox';
import { initialCommonNormDraft } from '../../lib/plan-common-norm-form.util';
import { PLAN_COMMON_NORM_TEXT } from '../../lib/plan-norms-now.texts';
import type {
    PlanCommonNormPreview as PreviewData,
    PlanNorm,
} from '../../model/plans-by-day.types';
import { PlanCommonNormForm } from '../by-day/PlanCommonNormForm';
import { PlanCommonNormPreview } from '../by-day/PlanCommonNormPreview';

/*
 * «Одна норма для всех»: форма (показатель заполнен, «все сотрудники»,
 * значение, срок, «действует с» — 1-е число месяца) и под ней предпросмотр
 * «С 01.12.2026 эта норма заменит личные нормы:» — по сотруднику с
 * галочкой «оставить исключением».
 */

const T = PLAN_COMMON_NORM_TEXT;
const NAMES: Record<number, string> = { 25: 'Елена Буслаева', 31: 'Аида Асанова' };
const employeeName = (userId: number | null): string =>
    userId === null ? 'Все сотрудники' : (NAMES[userId] ?? `№${userId}`);

const norm = (userId: number, value = 30): PlanNorm => ({
    id: `n${userId}`,
    userId,
    code: 'presentations_done',
    periodUnit: 'month',
    value,
    validFrom: '2000-01-01',
    status: 'active',
    createdBy: null,
    createdAt: null,
});

const PREVIEW: PreviewData = {
    validFrom: '2026-12-01',
    replaced: [norm(25), norm(31, 20)],
    othersReplaced: 3,
};

const previewProps = (patch: Partial<{ keep: number[] }> = {}) => ({
    status: 'ready' as const,
    preview: PREVIEW,
    keep: [31],
    employeeName,
    onToggle: vi.fn(),
    onRetry: vi.fn(),
    ...patch,
});

const elementsOf = (node: ReactNode): ReactElement[] => {
    if (Array.isArray(node)) return node.flatMap(elementsOf);
    if (!isValidElement(node)) return [];
    const { children } = node.props as { children?: ReactNode };
    return [node, ...elementsOf(children)];
};

describe('форма «Одна норма для всех»', () => {
    it('показатель в заголовке, «все сотрудники», дата — 1-е число месяца, кнопка применения', () => {
        const html = renderToStaticMarkup(
            createElement(PlanCommonNormForm, {
                indicatorName: 'Презентации',
                draft: initialCommonNormDraft('2026-12-17'),
                onPatch: () => undefined,
                preview: null,
                error: null,
                busy: false,
                onSubmit: () => undefined,
                onCancel: () => undefined,
            }),
        );

        expect(html).toContain(T.title('Презентации'));
        expect(html).toContain(T.who);
        expect(html).toContain('value="2026-12-01"');
        expect(html).toContain(T.submit);
    });
});

describe('предпросмотр «кого заменит»', () => {
    it('заголовок с датой, сотрудники с прежней нормой, галочки «оставить исключением», остальные — числом', () => {
        const html = renderToStaticMarkup(
            createElement(PlanCommonNormPreview, previewProps()),
        );

        expect(html).toContain(T.previewTitle('01.12.2026'));
        expect(html).toContain('Елена Буслаева');
        expect(html).toContain('30 в месяц, всегда');
        expect(html).toContain('20 в месяц, всегда');
        expect(html).toContain(`aria-label="${T.keepAria('Аида Асанова')}"`);
        expect(html.split('role="checkbox"').length - 1).toBe(2);
        expect(html).toContain(T.others(3));
    });

    it('отмеченные — checked, остальные — нет; галочка переключает сотрудника', () => {
        const current = previewProps();
        const boxes = elementsOf(PlanCommonNormPreview(current)).filter(
            element => element.type === Checkbox,
        );
        const props = boxes.map(
            box =>
                box.props as {
                    checked: boolean;
                    onCheckedChange: () => void;
                },
        );

        expect(props.map(item => item.checked)).toEqual([false, true]);
        props[0]?.onCheckedChange();
        expect(current.onToggle).toHaveBeenCalledWith(25);
    });

    it('заменять некого — так и пишем; идёт проверка или не удалась — свой текст и «проверить ещё раз»', () => {
        const none = renderToStaticMarkup(
            createElement(PlanCommonNormPreview, {
                ...previewProps(),
                preview: { validFrom: '2026-12-01', replaced: [], othersReplaced: 0 },
            }),
        );
        expect(none).toContain(T.previewNone('01.12.2026'));
        expect(none).not.toContain('role="checkbox"');

        const loading = renderToStaticMarkup(
            createElement(PlanCommonNormPreview, {
                ...previewProps(),
                status: 'loading',
            }),
        );
        expect(loading).toContain(T.previewLoading);

        const failed = previewProps();
        const tree = PlanCommonNormPreview({ ...failed, status: 'error' });
        const retry = elementsOf(tree).find(
            element =>
                (element.props as { children?: ReactNode }).children ===
                T.previewRetry,
        );
        (retry?.props as { onClick?: () => void }).onClick?.();
        expect(failed.onRetry).toHaveBeenCalled();
    });
});
