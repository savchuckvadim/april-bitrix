import { describe, expect, it } from 'vitest';
import { dealFieldsSaveNote } from '../deal-fields-save-note.util';

describe('пометка способа сохранения у полей сделки', () => {
    it('со сделкой: «сохраняется в сделку сразу»', () => {
        expect(dealFieldsSaveNote(true)).toMatchObject({ tone: 'success', text: 'сохраняется в сделку сразу' });
    });

    it('без сделки значения уйдут только в документ, пометка предупреждает', () => {
        const note = dealFieldsSaveNote(false);
        expect(note.tone).toBe('warning');
        expect(note.text).toContain('только в документ');
    });
});
