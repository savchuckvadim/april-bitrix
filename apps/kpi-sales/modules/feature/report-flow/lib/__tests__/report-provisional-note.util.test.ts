import { describe, expect, it } from 'vitest';
import { format } from 'date-fns';
import type { ReportProvisional } from '@/modules/entities/report/model/types/report/report-provisional.type';
import {
    REPORT_PROVISIONAL_NOTE_TEXT,
    resolveReportProvisionalNote,
    type ReportProvisionalNoteInput,
} from '../report-provisional-note.util';

/*
 * Подпись «Данные на ЧЧ:ММ — обновляем…» у предварительных цифр событий:
 * всем, пока итог не пришёл; правило показа — как у «Данные на…» дайджеста
 * (данные отстают от записи цифр больше чем на 2 минуты).
 */

const GENERATED = '2026-12-23T06:40:00.000Z';
const minutesBefore = (minutes: number) =>
    new Date(Date.parse(GENERATED) - minutes * 60_000).toISOString();
const AS_OF = minutesBefore(9);
const AT = format(new Date(AS_OF), 'HH:mm');

const provisional = (
    overrides: Partial<ReportProvisional> = {},
): ReportProvisional => ({
    dataAsOf: AS_OF,
    pending: [],
    generatedAt: GENERATED,
    ...overrides,
});

const input = (
    overrides: Partial<ReportProvisionalNoteInput> = {},
): ReportProvisionalNoteInput => ({
    provisional: provisional(),
    isFailed: false,
    needsEvents: true,
    isPeriodRequestScheduled: false,
    ...overrides,
});

describe('resolveReportProvisionalNote', () => {
    it('предварительные цифры хранилища — «Данные на ЧЧ:ММ — обновляем…»', () => {
        expect(resolveReportProvisionalNote(input())).toEqual({
            tone: 'muted',
            text: `Данные на ${AT} — обновляем…`,
        });
        expect(REPORT_PROVISIONAL_NOTE_TEXT.refreshing(AT)).toBe(
            `Данные на ${AT} — обновляем…`,
        );
    });

    it('данные вчерашние (первое открытие после простоя) — с датой', () => {
        const yesterday = minutesBefore(24 * 60);
        expect(
            resolveReportProvisionalNote(
                input({ provisional: provisional({ dataAsOf: yesterday }) }),
            )?.text,
        ).toBe(`Данные на ${format(new Date(yesterday), 'dd.MM HH:mm')} — обновляем…`);
    });

    it('итог пришёл (пометки нет) — подписи нет', () => {
        expect(resolveReportProvisionalNote(input({ provisional: null }))).toBeNull();
    });

    it('цифры свежие, не хватает только колонок — подписи времени нет (там «…»)', () => {
        expect(
            resolveReportProvisionalNote(
                input({
                    provisional: provisional({
                        dataAsOf: null,
                        pending: ['tasks_overdue'],
                    }),
                }),
            ),
        ).toBeNull();
    });

    it('данные отстают на 2 минуты и меньше — подписи нет (правило дайджеста)', () => {
        expect(
            resolveReportProvisionalNote(
                input({ provisional: provisional({ dataAsOf: minutesBefore(2) }) }),
            ),
        ).toBeNull();
    });

    it('итог не удался — честно: «Не удалось обновить, показаны данные на …»', () => {
        expect(resolveReportProvisionalNote(input({ isFailed: true }))).toEqual({
            tone: 'warning',
            text: `Не удалось обновить, показаны данные на ${AT}`,
        });
    });

    it('вкладке не нужны события или запрос периода после стрелок ещё не ушёл — подписи нет', () => {
        expect(
            resolveReportProvisionalNote(input({ needsEvents: false })),
        ).toBeNull();
        expect(
            resolveReportProvisionalNote(input({ isPeriodRequestScheduled: true })),
        ).toBeNull();
    });
});
