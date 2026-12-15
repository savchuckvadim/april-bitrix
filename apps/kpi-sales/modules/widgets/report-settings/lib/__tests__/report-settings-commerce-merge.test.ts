import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { normalizePortalViewResponse } from '@/modules/feature/portal-view/lib/portal-view-normalize';
import { BREAKDOWNS_TEXT } from '../../consts/report-settings-breakdowns.texts';
import { ReportSettingsClientTypeSplitCard } from '../../ui/ReportSettingsClientTypeSplitCard';
import {
    breakdownColumnCodes,
    setClientTypeCommerceMerge,
    setClientTypeSplit,
} from '../report-settings-breakdowns';
import {
    buildSaveBody,
    formFromView,
    isFormDirty,
    type ReportSettingsCatalog,
} from '../report-settings-form';
import { INDICATORS, portalView } from './report-settings-indicators.fixtures';

/*
 * «ИП, физлица и адвокаты — коммерция» (report_view_client_type_commerce_merge)
 * рядом с разрезом по типу клиента: флаг из ответа сервера (только
 * включённым), в тело сохранения — только изменённый, подколонки разреза —
 * «бюджет / коммерсы / тип не задан» вместо «прочих».
 */

const CATALOG: ReportSettingsCatalog = { badges: [], indicators: INDICATORS };

describe('флаг в настройках вида', () => {
    it('сервер присылает поле только включённым; мусор — выключено', () => {
        expect(
            normalizePortalViewResponse({ view: {} }).view,
        ).not.toHaveProperty('clientTypeCommerceMerge');
        expect(
            normalizePortalViewResponse({
                view: { clientTypeCommerceMerge: 'yes' },
            }).view.clientTypeCommerceMerge,
        ).toBeUndefined();
        expect(
            normalizePortalViewResponse({
                view: { clientTypeCommerceMerge: true },
            }).view.clientTypeCommerceMerge,
        ).toBe(true);
    });

    it('форма: выключено по умолчанию, включённое с сервера — включено', () => {
        expect(formFromView(portalView()).clientTypeCommerceMerge).toBe(false);
        expect(
            formFromView(portalView({ clientTypeCommerceMerge: true }))
                .clientTypeCommerceMerge,
        ).toBe(true);
    });
});

describe('сохранение', () => {
    it('включили — в теле только флаг; вернули — изменений нет', () => {
        const current = portalView();
        const on = setClientTypeCommerceMerge(formFromView(current), true);
        expect(buildSaveBody(current, on, CATALOG)).toEqual({
            clientTypeCommerceMerge: true,
        });
        expect(
            isFormDirty(
                current,
                setClientTypeCommerceMerge(on, false),
                CATALOG,
            ),
        ).toBe(false);
    });

    it('выключили включённое — в теле false', () => {
        const current = portalView({ clientTypeCommerceMerge: true });
        const off = setClientTypeCommerceMerge(formFromView(current), false);
        expect(buildSaveBody(current, off, CATALOG)).toEqual({
            clientTypeCommerceMerge: false,
        });
    });
});

describe('подколонки разреза', () => {
    it('по умолчанию — бюджет / коммерсы / прочие', () => {
        const form = setClientTypeSplit(
            formFromView(portalView()),
            'call_done',
            true,
        );
        expect([...breakdownColumnCodes(form)]).toEqual([
            'call_done__ct__state',
            'call_done__ct__commerc',
            'call_done__ct__other',
        ]);
    });

    it('«в коммерцию» — бюджет / коммерсы / тип не задан', () => {
        const form = setClientTypeCommerceMerge(
            setClientTypeSplit(formFromView(portalView()), 'call_done', true),
            true,
        );
        expect([...breakdownColumnCodes(form)]).toEqual([
            'call_done__ct__state',
            'call_done__ct__commerc',
            'call_done__ct__unset',
        ]);
    });
});

describe('карточка разреза', () => {
    const render = (commerceMerge: boolean): string =>
        renderToStaticMarkup(
            createElement(ReportSettingsClientTypeSplitCard, {
                choices: [
                    { code: 'call_done', name: 'Звонок', selected: true },
                ],
                onChange: () => undefined,
                commerceMerge,
                onCommerceMergeChange: () => undefined,
            }),
        );

    it('включено — пояснение «тип не задан», переключатель включён, без кодов', () => {
        const T = BREAKDOWNS_TEXT.clientTypeSplit;
        const markup = render(true);
        expect(markup).toContain('бюджет / коммерсы / тип не задан');
        expect(markup).not.toContain('бюджет / коммерсы / прочие');
        expect(markup).toContain(T.commerceMergeLabel);
        expect(markup).toContain(T.commerceMergeHint);
        expect(markup).toContain('aria-checked="true"');
        expect(markup).not.toContain('commerce_merge');
        expect(markup).not.toContain('__ct__');
    });
});
