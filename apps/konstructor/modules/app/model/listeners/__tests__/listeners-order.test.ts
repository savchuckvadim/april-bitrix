import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Порядок регистрации слушателей в startStoreListeners, на который опираются
 * тесты налога (provider-tax.listener.test): поставщик сделки раньше пересчёта
 * набора, пересчёт раньше налога. Слушатели одного действия идут в порядке
 * регистрации; переставили — пересмотрите тесты налога.
 */
const SOURCE = readFileSync(path.resolve(__dirname, '../start-store-listeners.ts'), 'utf8');
const body = SOURCE.slice(SOURCE.indexOf('export function startStoreListeners'));
const positionOf = (call: string): number => body.indexOf(`${call}(listenerMiddleware)`);

describe('порядок слушателей поставщика и налога', () => {
    it('поставщик сделки → пересчёт набора → налог', () => {
        const dealProvider = positionOf('setupDealProviderListener');
        const rowSetSync = positionOf('setupRowSetSyncListener');
        const tax = positionOf('setupProviderTaxListener');
        expect(dealProvider).toBeGreaterThan(-1);
        expect(dealProvider).toBeLessThan(rowSetSync);
        expect(rowSetSync).toBeLessThan(tax);
    });
});
