import { describe, expect, it } from 'vitest';
import { format } from 'date-fns';
import { mergeDigestPartial } from '@/modules/entities/digest';
import {
    digestReport,
    partialAfterBase,
    partialAfterTasks,
} from '@/modules/entities/digest/__tests__/digest-report.fixture';
import { formatDataAsOf } from '../data-as-of.util';
import { busyWithDataText } from '../toolbar.util';

/**
 * Шапка во время частей: подпись «Данные на…» (готовая копия дня) считается
 * по промежуточному ответу так же, как по итогу, и не ломается слиянием с
 * показанным; тихий бейдж говорит «догружаем», пока на экране не всё.
 */
const GENERATED = '2026-12-23T12:00:00.000Z';
const COPY_AT = '2026-12-23T11:45:00.000Z';
const LABEL = `Данные на ${format(new Date(COPY_AT), 'HH:mm')} · обновляются автоматически`;

describe('«Данные на…» в промежуточном ответе', () => {
    it('промежуточный из готовой копии — подпись как у итога', () => {
        const partial = partialAfterBase({ generatedAt: GENERATED, dataAsOf: COPY_AT });
        expect(formatDataAsOf(partial.dataAsOf, partial.generatedAt, true)).toBe(LABEL);
    });

    it('слияние с показанным берёт «Данные на» и время сборки нового ответа', () => {
        const shown = digestReport({
            generatedAt: '2026-12-23T11:55:00.000Z',
            dataAsOf: '2026-12-23T11:00:00.000Z',
        });
        const merged = mergeDigestPartial(
            shown,
            partialAfterTasks({ generatedAt: GENERATED, dataAsOf: COPY_AT }),
        );
        expect(formatDataAsOf(merged.dataAsOf, merged.generatedAt, true)).toBe(LABEL);
    });

    it('свежий промежуточный (не из копии) — подписи нет', () => {
        const merged = mergeDigestPartial(
            digestReport({ dataAsOf: COPY_AT }),
            partialAfterBase({ generatedAt: GENERATED, dataAsOf: null }),
        );
        expect(formatDataAsOf(merged.dataAsOf, merged.generatedAt, true)).toBeNull();
    });
});

describe('busyWithDataText — тихий бейдж с данными на экране', () => {
    it('часть разделов ещё считается — «догружаем», иначе — «обновляем»', () => {
        expect(busyWithDataText(true)).toBe('догружаем…');
        expect(busyWithDataText(false)).toBe('обновляем…');
    });
});
