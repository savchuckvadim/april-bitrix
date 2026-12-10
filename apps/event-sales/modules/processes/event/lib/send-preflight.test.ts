import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { hasIncompleteLeadMarks } from './send-preflight';

/** Минимальный срез состояния — только то, что читает проверка пометок. */
const makeState = (over: {
    workStatus: string;
    leadId?: number;
    taskLeads?: string[];
    marks?: Record<
        number,
        {
            siteStatusCode: string | null;
            notCaTypeCode: string | null;
            regNumber?: string | null;
        }
    >;
    marksStatus?: string;
    /** Запрашивали, но Битрикс не вернул (удалён, нет прав). */
    checkedIds?: number[];
    requireRequests?: boolean;
    requireLeads?: boolean;
    /** На портале нет поля «Статус Заявки». */
    noSiteStatusField?: boolean;
}): RootState =>
    ({
        eventReport: {
            report: {
                workStatus: { current: { code: over.workStatus } },
            },
        },
        app: {
            bitrix: { lead: over.leadId ? { ID: over.leadId } : null },
            config: {
                requireLeadMarksRequests: over.requireRequests ?? true,
                requireLeadMarksLeads: over.requireLeads ?? true,
            },
        },
        portal: {
            portal: {
                lead: {
                    bitrixfields: over.noSiteStatusField
                        ? []
                        : [{ code: 'op_lead_site_status', bitrixId: 'SITE' }],
                },
            },
        },
        eventTask: {
            current: over.taskLeads ? { ufCrmTask: over.taskLeads } : null,
        },
        leadMarks: {
            status: over.marksStatus ?? 'ready',
            checkedIds: over.checkedIds ?? [],
            byId: Object.fromEntries(
                Object.entries(over.marks ?? {}).map(([id, mark]) => [
                    id,
                    {
                        id: Number(id),
                        title: '',
                        statusId: null,
                        saleDealId: null,
                        regNumber: null,
                        ...mark,
                    },
                ]),
            ),
        },
    }) as unknown as RootState;

describe('hasIncompleteLeadMarks', () => {
    it('не финальный статус — пометки не требуются', () => {
        expect(
            hasIncompleteLeadMarks(
                makeState({ workStatus: 'inJob', leadId: 5 }),
            ),
        ).toBe(false);
    });

    it('продажа с незакрытой заявкой — стоп', () => {
        expect(
            hasIncompleteLeadMarks(
                makeState({
                    workStatus: 'success',
                    leadId: 5,
                    marks: { 5: { siteStatusCode: null, notCaTypeCode: null } },
                }),
            ),
        ).toBe(true);
    });

    it('«не ЦА» без типа — не закрыта, с типом — закрыта', () => {
        const notCa = (notCaTypeCode: string | null) =>
            makeState({
                workStatus: 'fail',
                leadId: 5,
                marks: {
                    5: {
                        siteStatusCode: 'op_lead_site_status3',
                        notCaTypeCode,
                    },
                },
            });
        expect(hasIncompleteLeadMarks(notCa(null))).toBe(true);
        expect(hasIncompleteLeadMarks(notCa('op_lead_not_ca_type1'))).toBe(
            false,
        );
    });

    it('пометки ещё не загружены — считаем незакрытыми (окно их подтянет)', () => {
        expect(
            hasIncompleteLeadMarks(
                makeState({ workStatus: 'fail', taskLeads: ['L_7'] }),
            ),
        ).toBe(true);
    });

    it('ошибка загрузки пометок НЕ блокирует отправку', () => {
        expect(
            hasIncompleteLeadMarks(
                makeState({
                    workStatus: 'fail',
                    leadId: 5,
                    marksStatus: 'error',
                }),
            ),
        ).toBe(false);
    });

    it('лидов у дела нет — требовать нечего', () => {
        expect(
            hasIncompleteLeadMarks(makeState({ workStatus: 'success' })),
        ).toBe(false);
    });
    describe('заявки и обычные лиды — по настройкам портала', () => {
        const open = { siteStatusCode: null, notCaTypeCode: null };
        const request = { ...open, regNumber: 'P-1' };

        it('обычные лиды не обязательны — открытый лид не держит отказ', () => {
            expect(
                hasIncompleteLeadMarks(
                    makeState({
                        workStatus: 'fail',
                        leadId: 5,
                        marks: { 5: open },
                        requireLeads: false,
                    }),
                ),
            ).toBe(false);
        });

        it('…а заявка с «Кодом партнёра» по-прежнему держит', () => {
            expect(
                hasIncompleteLeadMarks(
                    makeState({
                        workStatus: 'fail',
                        leadId: 5,
                        marks: { 5: request },
                        requireLeads: false,
                    }),
                ),
            ).toBe(true);
        });

        it('заявки не обязательны — заявка не держит, лид держит', () => {
            const state = (mark: typeof open) =>
                makeState({
                    workStatus: 'success',
                    leadId: 5,
                    marks: { 5: mark },
                    requireRequests: false,
                });
            expect(hasIncompleteLeadMarks(state(request))).toBe(false);
            expect(hasIncompleteLeadMarks(state(open))).toBe(true);
        });

        it('оба выключены — не держит даже незагруженный', () => {
            expect(
                hasIncompleteLeadMarks(
                    makeState({
                        workStatus: 'fail',
                        taskLeads: ['L_7'],
                        requireRequests: false,
                        requireLeads: false,
                    }),
                ),
            ).toBe(false);
        });
    });

    it('лид запрашивали, а Битрикс не вернул — не держит («лидов нет»)', () => {
        expect(
            hasIncompleteLeadMarks(
                makeState({
                    workStatus: 'fail',
                    taskLeads: ['L_7'],
                    checkedIds: [7],
                }),
            ),
        ).toBe(false);
    });

    it('на портале нет поля «Статус Заявки» — отмечать негде, не держит', () => {
        expect(
            hasIncompleteLeadMarks(
                makeState({
                    workStatus: 'fail',
                    leadId: 5,
                    marks: { 5: { siteStatusCode: null, notCaTypeCode: null } },
                    noSiteStatusField: true,
                }),
            ),
        ).toBe(false);
    });
});
