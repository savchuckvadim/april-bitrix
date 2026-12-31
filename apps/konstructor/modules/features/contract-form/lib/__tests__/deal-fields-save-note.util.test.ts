import { describe, expect, it } from 'vitest';
import { dealFieldsSaveNote } from '../deal-fields-save-note.util';

describe('пометка способа сохранения у полей сделки', () => {
    it('со сделкой: «сохраняется в сделку сразу»', () => {
        expect(dealFieldsSaveNote('deal')).toMatchObject({ tone: 'success', text: 'сохраняется в сделку сразу' });
    });

    it('без сделки значения уйдут только в документ, пометка предупреждает', () => {
        const note = dealFieldsSaveNote('no-deal');
        expect(note.tone).toBe('warning');
        expect(note.text).toContain('только в документ');
    });

    it('следующий период: поле уходит в него, действующий комплект не меняется', () => {
        const note = dealFieldsSaveNote('next-period');
        expect(note).toMatchObject({ tone: 'success', text: 'сохраняется в следующий период сразу' });
        expect(note.title).toContain('действующего комплекта не меняются');
    });

    it('следующий период ещё не сохранён: пометка предупреждает', () => {
        expect(dealFieldsSaveNote('next-period-unsaved')).toMatchObject({
            tone: 'warning',
            text: 'следующий период ещё не сохранён',
        });
    });
});
