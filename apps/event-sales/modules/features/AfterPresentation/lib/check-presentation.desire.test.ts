import { describe, expect, it } from 'vitest';
import {
    composeDesireValue,
    desireDraftFromValue,
    desireReasonLabel,
    DESIRE_OPTIONS,
    EMPTY_DESIRE,
    isDesireAnswered,
    toDesireChoice,
} from './check-presentation.desire';

/**
 * Пункт «Желание работать с Гарантом»: переключатель «Хочу / Не хочу» и
 * причина. Значение собирает и разбирает пакет флоу — тот же код, что у
 * бэка; здесь проверяется, что форма им пользуется честно.
 */
describe('«Желание»: сборка значения', () => {
    it('выбор и причина — «Хочу — что понравилось: …»', () => {
        expect(
            composeDesireValue({ choice: 'want', reason: ' таблицы ' }),
        ).toBe('Хочу — что понравилось: таблицы');
        expect(
            composeDesireValue({ choice: 'not_want', reason: 'цены' }),
        ).toBe('Не хочу — чего не хватило: цены');
    });

    it('выбор без причины — в поле только выбор', () => {
        expect(composeDesireValue({ choice: 'not_want', reason: '  ' })).toBe(
            'Не хочу',
        );
    });

    it('без выбора — причина как есть, пункт не заполнен', () => {
        const value = composeDesireValue({
            choice: null,
            reason: 'Первое впечатление хорошее',
        });

        expect(value).toBe('Первое впечатление хорошее');
        expect(isDesireAnswered(value)).toBe(false);
    });
});

describe('«Желание»: разбор сохранённого ответа', () => {
    it('собранное формой разбирается обратно в выбор и причину', () => {
        for (const draft of [
            { choice: 'want' as const, reason: 'судебная практика' },
            { choice: 'not_want' as const, reason: '' },
        ]) {
            expect(desireDraftFromValue(composeDesireValue(draft))).toEqual(
                draft,
            );
        }
    });

    it('старый текст «Хвоста» — в причину как есть, выбор не выдумывается', () => {
        // Ответ прежнего состава или свободный текст: решать за менеджера
        // «хочет или нет» форма не вправе, но и терять его слова нельзя.
        expect(
            desireDraftFromValue('  Хочу подумать, позвонит в пятницу '),
        ).toEqual({
            choice: null,
            reason: 'Хочу подумать, позвонит в пятницу',
        });
        expect(desireDraftFromValue('Понравился поиск')).toEqual({
            choice: null,
            reason: 'Понравился поиск',
        });
    });

    it('пусто и не строка — пустой черновик', () => {
        expect(desireDraftFromValue(undefined)).toEqual(EMPTY_DESIRE);
        expect(desireDraftFromValue('   ')).toEqual(EMPTY_DESIRE);
        expect(desireDraftFromValue(true)).toEqual(EMPTY_DESIRE);
    });
});

describe('«Желание»: обязательность и подписи', () => {
    it('заполнено ровно тогда, когда сделан выбор', () => {
        expect(isDesireAnswered('Хочу')).toBe(true);
        expect(isDesireAnswered('Не хочу — чего не хватило: цены')).toBe(true);
        expect(isDesireAnswered('')).toBe(false);
        expect(isDesireAnswered(undefined)).toBe(false);
        expect(isDesireAnswered('нравится')).toBe(false);
    });

    it('подпись причины зависит от выбора', () => {
        expect(desireReasonLabel('want')).toBe('Что понравилось');
        expect(desireReasonLabel('not_want')).toBe('Чего не хватило');
        expect(desireReasonLabel(null)).toBe('Причина');
    });

    it('варианты переключателя — подписи набора бэка, по-русски', () => {
        expect(DESIRE_OPTIONS.map(option => option.label)).toEqual([
            'Хочу',
            'Не хочу',
        ]);
        expect(toDesireChoice('want')).toBe('want');
        expect(toDesireChoice('maybe')).toBeNull();
    });
});
