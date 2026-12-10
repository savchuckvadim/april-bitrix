import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { checkPresentationData } from '../data/check-presentation';
import type { CheckPresentationValue } from '../type/check-presentation-type';
import {
    selectInterlocutorPostWrite,
    selectReportSubmitOverrides,
} from './check-presentation.submit';

/**
 * Что отправка дописывает в снимок отчёта: собранную строку «С какой
 * системой работает» и должность контакта; когда пишет должность в контакт.
 */
const DEAL_FIELDS = [
    {
        code: 'concurents_multiple',
        bitrixId: 'CONC',
        items: [
            { code: 'consultant', name: 'Консультант', bitrixId: 11 },
            { code: 'kodeks', name: 'Кодекс', bitrixId: 12 },
            { code: 'tehexpert', name: 'Техэксперт', bitrixId: 13 },
        ],
    },
    { code: 'op_concurent_pay_date', bitrixId: 'PAY', items: [] },
    { code: 'op_concurent_contract_date', bitrixId: 'CONTRACT', items: [] },
];

const makeState = (over: {
    answers?: Record<string, CheckPresentationValue>;
    committed?: Record<string, CheckPresentationValue>;
    contact?: Record<string, unknown> | null;
    deal?: Record<string, unknown>;
    concurentCodes?: string[] | null;
    valueByCode?: Record<string, string>;
}): RootState =>
    ({
        app: {
            bitrix: {
                deal: over.deal ?? {
                    ID: '10',
                    UF_CRM_CONC: ['11', '13'],
                    UF_CRM_PAY: '2026-12-31T00:00:00+03:00',
                    UF_CRM_CONTRACT: '',
                },
            },
        },
        portal: { portal: { bitrixDeal: { bitrixfields: DEAL_FIELDS } } },
        purchaseSignals: {
            valueByCode: over.valueByCode ?? {},
            concurentCodes: over.concurentCodes ?? null,
        },
        contact: { current: { report: over.contact ?? null } },
        afterPresentation: {
            checkPresentation: {
                items: checkPresentationData,
                answers: over.answers ?? {},
                committed: over.committed ?? {},
            },
        },
    }) as unknown as RootState;

describe('selectReportSubmitOverrides — «С какой системой работает»', () => {
    it('конкуренты и сроки из карточки + ввод «Сколько платят»', () => {
        const overrides = selectReportSubmitOverrides(
            makeState({
                answers: { op_5k_competitor: '15 000 в месяц' },
                valueByCode: { op_concurent_contract_date: '2027-01-07' },
            }),
        );
        expect(overrides.op_5k_competitor).toBe(
            'Консультант, Техэксперт · оплачено до 31.12.2026 · договор до 07.01.2027 · платят: 15 000 в месяц',
        );
    });

    it('только что отмеченные конкуренты сильнее карточки', () => {
        const overrides = selectReportSubmitOverrides(
            makeState({ concurentCodes: ['kodeks'] }),
        );
        expect(overrides.op_5k_competitor).toBe(
            'Кодекс · оплачено до 31.12.2026',
        );
    });

    it('в форме уже собранная строка — повтор не дублирует', () => {
        const first = selectReportSubmitOverrides(
            makeState({ answers: { op_5k_competitor: '10 000' } }),
        ).op_5k_competitor;
        const second = selectReportSubmitOverrides(
            makeState({ answers: { op_5k_competitor: first ?? '' } }),
        ).op_5k_competitor;
        expect(second).toBe(first);
    });
});

describe('selectReportSubmitOverrides — «Собеседник»', () => {
    it('поле пусто, у контакта есть должность — она уходит в отчёт', () => {
        const overrides = selectReportSubmitOverrides(
            makeState({ contact: { ID: '5', POST: ' Главбух ' } }),
        );
        expect(overrides.op_pres_interlocutor_post).toBe('Главбух');
    });

    it('менеджер вписал свою — её не подменяем', () => {
        const overrides = selectReportSubmitOverrides(
            makeState({
                contact: { ID: '5', POST: 'Главбух' },
                answers: { op_pres_interlocutor_post: 'Директор' },
            }),
        );
        expect(overrides.op_pres_interlocutor_post).toBeUndefined();
    });
});

describe('selectInterlocutorPostWrite — должность в контакт', () => {
    const committed = { op_pres_interlocutor_post: ' Юрист ' };

    it('у контакта пусто, в отчёте есть — пишем', () => {
        expect(
            selectInterlocutorPostWrite(
                makeState({ contact: { ID: '5', POST: '' }, committed }),
            ),
        ).toEqual({ contactId: 5, post: 'Юрист' });
    });

    it('у контакта должность есть — не перетираем', () => {
        expect(
            selectInterlocutorPostWrite(
                makeState({ contact: { ID: '5', POST: 'Главбух' }, committed }),
            ),
        ).toBeNull();
    });

    it('контакта нет или в отчёте пусто — нечего писать', () => {
        expect(
            selectInterlocutorPostWrite(makeState({ committed })),
        ).toBeNull();
        expect(
            selectInterlocutorPostWrite(
                makeState({ contact: { ID: '5' }, committed: {} }),
            ),
        ).toBeNull();
    });
});
