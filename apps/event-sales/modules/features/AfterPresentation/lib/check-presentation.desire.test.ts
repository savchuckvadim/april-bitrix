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
 * Пункт «Желание работать с Гарантом»: переключатель «Хочу / Не хочу /
 * Не выяснил» и причина. Значение собирает и разбирает пакет флоу — тот же код, что у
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
        const draft = { choice: null, reason: 'Первое впечатление хорошее' };

        expect(composeDesireValue(draft)).toBe('Первое впечатление хорошее');
        expect(isDesireAnswered(draft)).toBe(false);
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

    it('пусто — пустой черновик', () => {
        expect(desireDraftFromValue(undefined)).toEqual(EMPTY_DESIRE);
        expect(desireDraftFromValue('   ')).toEqual(EMPTY_DESIRE);
    });
});

describe('«Желание»: обязательность и подписи', () => {
    it('заполнено ровно тогда, когда сделан выбор', () => {
        expect(isDesireAnswered({ choice: 'want', reason: '' })).toBe(true);
        expect(isDesireAnswered({ choice: 'not_want', reason: 'цены' })).toBe(
            true,
        );
        expect(isDesireAnswered(EMPTY_DESIRE)).toBe(false);
        expect(isDesireAnswered({ choice: null, reason: 'нравится' })).toBe(
            false,
        );
    });

    it('в причину набрали ровно «Хочу», переключатель не тронули — не заполнено', () => {
        // Значение без выбора — причина как есть, и разбор значения узнал
        // бы в нём выбор. Заполненность решает сделанный выбор.
        for (const reason of ['Хочу', 'Не хочу']) {
            const draft = { choice: null, reason };

            expect(composeDesireValue(draft)).toBe(reason);
            expect(isDesireAnswered(draft)).toBe(false);
        }
    });

    it('ответ, пришедший мимо формы, разбирается в выбор', () => {
        // Черновика нет (ручная правка поля): выбор берётся из значения.
        expect(isDesireAnswered(desireDraftFromValue('Хочу'))).toBe(true);
        expect(
            isDesireAnswered(desireDraftFromValue('Хочу подумать до пятницы')),
        ).toBe(false);
    });

    it('подпись причины зависит от выбора', () => {
        expect(desireReasonLabel('want')).toBe('Что понравилось');
        expect(desireReasonLabel('not_want')).toBe('Чего не хватило');
        expect(desireReasonLabel('unknown')).toBe('Почему не выяснили');
        expect(desireReasonLabel(null)).toBe('Причина');
    });

    it('варианты переключателя — подписи набора бэка, по-русски', () => {
        expect(DESIRE_OPTIONS.map(option => option.label)).toEqual([
            'Хочу',
            'Не хочу',
            'Не выяснил',
        ]);
        expect(toDesireChoice('want')).toBe('want');
        expect(toDesireChoice('unknown')).toBe('unknown');
        expect(toDesireChoice('maybe')).toBeNull();
    });
});

/*
 * «Не выяснил» (03.12.2026) — ответ, а не пропуск: менеджер честно
 * говорит, что желание клиента не узнал. Пункт им заполнен, отправку не
 * держит; причина, как и у двух других выборов, необязательна.
 */
describe('«Желание»: выбор «Не выяснил»', () => {
    it('выбор без причины — заполнено, в поле «Не выяснил»', () => {
        const draft = { choice: 'unknown' as const, reason: '' };

        expect(isDesireAnswered(draft)).toBe(true);
        expect(composeDesireValue(draft)).toBe('Не выяснил');
    });

    it('с причиной — «Не выяснил — почему: …»', () => {
        expect(
            composeDesireValue({
                choice: 'unknown',
                reason: ' не дошли до вопроса ',
            }),
        ).toBe('Не выяснил — почему: не дошли до вопроса');
    });

    it('сохранённое «Не выяснил» при повторном открытии — снова выбор', () => {
        for (const draft of [
            { choice: 'unknown' as const, reason: '' },
            { choice: 'unknown' as const, reason: 'клиент торопился' },
        ]) {
            const reopened = desireDraftFromValue(composeDesireValue(draft));

            expect(reopened).toEqual(draft);
            expect(isDesireAnswered(reopened)).toBe(true);
        }
    });

    it('прежние «Хочу» / «Не хочу» разбираются как раньше', () => {
        expect(desireDraftFromValue('Хочу')).toEqual({
            choice: 'want',
            reason: '',
        });
        expect(
            desireDraftFromValue('Не хочу — чего не хватило: цены'),
        ).toEqual({ choice: 'not_want', reason: 'цены' });
    });
});
