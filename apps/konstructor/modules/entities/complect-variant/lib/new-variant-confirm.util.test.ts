import { describe, expect, it } from 'vitest';
import { resolveNewVariantConfirm } from './new-variant-confirm.util';

describe('resolveNewVariantConfirm', () => {
    it('открытый вариант без правок — спрашивать нечего', () => {
        expect(
            resolveNewVariantConfirm({
                openTitle: 'А',
                hasUnsavedChanges: false,
                hasRows: true,
            }),
        ).toBeNull();
    });

    it('открытый вариант с правками — сообщает, куда они запишутся', () => {
        const confirm = resolveNewVariantConfirm({
            openTitle: 'А',
            hasUnsavedChanges: true,
            hasRows: true,
        });
        expect(confirm?.description).toContain('«А»');
    });

    it('ничья сборка со строками — предупреждает о потере', () => {
        const confirm = resolveNewVariantConfirm({
            openTitle: null,
            hasUnsavedChanges: false,
            hasRows: true,
        });
        expect(confirm?.description).toContain('будет потеряна');
    });

    it('ничья пустая сборка — спрашивать нечего', () => {
        expect(
            resolveNewVariantConfirm({
                openTitle: null,
                hasUnsavedChanges: false,
                hasRows: false,
            }),
        ).toBeNull();
    });
});
