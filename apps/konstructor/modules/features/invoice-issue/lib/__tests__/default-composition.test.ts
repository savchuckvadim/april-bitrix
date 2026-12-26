import { describe, expect, it } from 'vitest';
import { shouldMarkDefaultComposition } from '../default-composition.util';

const quick = { isReady: true, hadBuild: false, hasMainRow: true };

describe('пометка «наполнение по умолчанию»', () => {
    it('строку собрали в форме быстрого или экспресс-счёта, наполнение не смотрели — ставится', () => {
        expect(shouldMarkDefaultComposition({ ...quick, reviewState: undefined })).toBe(true);
    });

    it('наполнение уже смотрели («Комплект», окно наполнения) — «Сразу к счёту» и плитка её не ставят', () => {
        expect(shouldMarkDefaultComposition({ ...quick, reviewState: true })).toBe(false);
    });

    it('пометка уже стоит или сборка пришла со сделкой — не трогаем', () => {
        expect(shouldMarkDefaultComposition({ ...quick, reviewState: false })).toBe(false);
        expect(shouldMarkDefaultComposition({ ...quick, hadBuild: true, reviewState: undefined })).toBe(false);
    });
});
