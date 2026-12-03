import { describe, expect, it } from 'vitest';
import type { EnqueueDeliverySummary } from '@/modules/processes/event-outbox/model/OutboxThunk';
import { OUTBOX_ENVELOPE_STATE } from '@/modules/processes/event-outbox/lib/outbox-envelope';
import { isPresentationReportSent, isReportHandedOver } from './report-handover';

/**
 * Что делать с формой после доставки: черновики потреблены, когда отчёт
 * передан на исполнение; ответы отчёта о презентации — отправлены, кроме
 * прямого исполнения не целиком (форму там сознательно не чистим).
 */

const ACCEPTED: EnqueueDeliverySummary = { status: 'accepted', persisted: true };
const EXECUTED: EnqueueDeliverySummary = {
    status: 'executed-direct',
    envelopeState: OUTBOX_ENVELOPE_STATE.delivered,
    deferred: [],
    persisted: true,
};
const INCOMPLETE: EnqueueDeliverySummary = {
    status: 'direct-incomplete',
    failedCommands: ['deal_update'],
    deferred: [],
    persisted: true,
};
const QUEUED: EnqueueDeliverySummary = { status: 'exhausted', persisted: true };
const REJECTED: EnqueueDeliverySummary = { status: 'rejected', persisted: true };
const LOST: EnqueueDeliverySummary = { status: 'exhausted', persisted: false };

describe('report-handover', () => {
    it('принят, исполнен прямо, в очереди — отчёт передан и отправлен', () => {
        for (const summary of [ACCEPTED, EXECUTED, QUEUED]) {
            expect(isReportHandedOver(summary)).toBe(true);
            expect(isPresentationReportSent(summary)).toBe(true);
        }
    });

    it('проведён не целиком — черновики потреблены, но отчёт о презентации остаётся делу', () => {
        expect(isReportHandedOver(INCOMPLETE)).toBe(true);
        expect(isPresentationReportSent(INCOMPLETE)).toBe(false);
    });

    it('конверт не лёг в хранилище и сеть легла — ничего не передано', () => {
        expect(isReportHandedOver(LOST)).toBe(false);
        expect(isPresentationReportSent(LOST)).toBe(false);
    });

    it('отказ бэка (4xx) — не передача, хоть конверт и записан', () => {
        expect(isReportHandedOver(REJECTED)).toBe(false);
        expect(isPresentationReportSent(REJECTED)).toBe(false);
    });
});
