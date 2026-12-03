import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { PresentationProp } from '@/modules/entities/EventPresentation/model/PresSlice';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { checkPresentationData } from '../data/check-presentation';
import type { CheckPresentationValue } from '../type/check-presentation-type';
import type { DesireDraft } from './check-presentation.desire';
import {
    selectPresentationReportFieldCodes,
    selectPresentationReportMissingIds,
} from './check-presentation.selectors';

const makeState = (over?: {
    answers?: Record<string, CheckPresentationValue>;
    desire?: Record<string, DesireDraft>;
    presentationDone?: boolean;
    withCheckPresentation?: boolean;
}): RootState =>
    ({
        app: {
            config: {
                withCheckPresentation: over?.withCheckPresentation ?? true,
            },
        },
        afterPresentation: {
            initialized: true,
            checkPresentation: {
                items: checkPresentationData,
                answers: over?.answers ?? {},
                desire: over?.desire ?? {},
            },
        },
        eventPresentation: {
            [PresentationProp.IS_PRESENTATION_DONE]:
                over?.presentationDone ?? true,
            [PresentationProp.IS_UNPLANNED_PRESENTATION]: false,
        },
        eventItemMenu: { type: EventItemResultType.RESULT },
    }) as unknown as RootState;

describe('selectPresentationReportMissingIds', () => {
    it('презентация проведена — пять обязательных пунктов ждут ответа', () => {
        expect(selectPresentationReportMissingIds(makeState())).toHaveLength(5);
    });

    it('отчёт неприменим (опросник на портале выключен) — требовать нечего', () => {
        expect(
            selectPresentationReportMissingIds(
                makeState({ withCheckPresentation: false }),
            ),
        ).toEqual([]);
        expect(
            selectPresentationReportMissingIds(
                makeState({ presentationDone: false }),
            ),
        ).toEqual([]);
    });

    it('«Желание»: «Хочу» в причине без выбора не закрывает пункт', () => {
        const state = makeState({
            answers: { op_xvost_desire: 'Хочу' },
            desire: { op_xvost_desire: { choice: null, reason: 'Хочу' } },
        });

        expect(selectPresentationReportMissingIds(state)).toContain(
            'op_xvost_desire',
        );
        expect(selectPresentationReportFieldCodes(state).answered).not.toContain(
            'op_xvost_desire',
        );
    });
});

describe('selectPresentationReportFieldCodes — что отчёт спрашивает сам', () => {
    it('отчёт на экране: все его поля и отдельно — отвеченные', () => {
        const codes = selectPresentationReportFieldCodes(
            makeState({ answers: { op_sale_date_prognoz: '2026-12-25' } }),
        );

        expect(codes.asked).toContain('op_sale_date_prognoz');
        expect(codes.asked).toHaveLength(checkPresentationData.length);
        expect(codes.answered).toEqual(['op_sale_date_prognoz']);
    });

    it('отчёта на экране нет — анкеты спрашивают всё как обычно', () => {
        expect(
            selectPresentationReportFieldCodes(
                makeState({ presentationDone: false }),
            ),
        ).toEqual({ asked: [], answered: [] });
    });
});
