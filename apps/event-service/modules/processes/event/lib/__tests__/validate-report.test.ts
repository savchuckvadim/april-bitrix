import { describe, expect, it } from 'vitest';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { getMissingFieldsText, hasErrors } from '../event-errors';
import { isFilledDate, validateReport } from '../validate-report';
import { getState } from './report-state.fixture';

const REQUIRED = 'Не заполнено обязательное поле';

describe('validateReport', () => {
    it('заполненный отчёт проходит', () => {
        expect(hasErrors(validateReport(getState()))).toBe(false);
    });

    it('без комментария не отправить', () => {
        const errors = validateReport(
            getState(state => {
                state.eventReport.report.comment = '';
            }),
        );
        expect(errors.comment).toBe('Напишите комментарий');
    });

    it('включённому плану нужны название и дата', () => {
        const errors = validateReport(
            getState(state => {
                state.eventPlanService.name = '';
                state.eventPlanService.date = '';
            }),
        );
        expect(errors.name).toBe(REQUIRED);
        expect(errors.date).toBe(REQUIRED);
    });

    it('при переносе название не нужно, а дата нужна', () => {
        const errors = validateReport(
            getState(state => {
                state.eventItemMenu.type = EventItemResultType.NORESULT;
                state.eventPlanService.name = '';
                state.eventPlanService.date = '';
            }),
        );
        expect(errors.name).toBe('');
        expect(errors.date).toBe(REQUIRED);
    });

    it('выключенный план ничего не требует', () => {
        const errors = validateReport(
            getState(state => {
                state.eventPlanService.isActive = false;
                state.eventPlanService.name = '';
                state.eventPlanService.date = '';
            }),
        );
        expect(hasErrors(errors)).toBe(false);
    });

    it('даты договора нужны, только если нашлась сделка', () => {
        const errors = validateReport(
            getState(state => {
                state.eventDeal.isActive = true;
                state.eventDeal.contractStart.current = '2026-01-01';
            }),
        );
        expect(errors.contractStart).toBe('');
        expect(errors.contractEnd).toBe(REQUIRED);
    });
});

describe('getMissingFieldsText', () => {
    it('называет незаполненное одной строкой', () => {
        const errors = validateReport(
            getState(state => {
                state.eventReport.report.comment = '';
                state.eventPlanService.date = '';
            }),
        );
        expect(getMissingFieldsText(errors)).toBe(
            'Заполните: комментарий, дату и время звонка',
        );
    });

    it('всё заполнено — пусто', () => {
        expect(getMissingFieldsText(validateReport(getState()))).toBe('');
    });

    it('ошибки нового контакта сюда не попадают', () => {
        const errors = validateReport(getState());
        errors.PHONE = 'Некорректный телефон';
        expect(getMissingFieldsText(errors)).toBe('');
    });
});

describe('isFilledDate', () => {
    it.each([
        ['2027-01-15T10:30', true],
        ['2027-01-15 10:30', true],
        ['', false],
        ['не дата', false],
    ])('%s → %s', (date, expected) => {
        expect(isFilledDate(date)).toBe(expected);
    });
});
