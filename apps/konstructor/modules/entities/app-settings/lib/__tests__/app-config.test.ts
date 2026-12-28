import { describe, expect, it } from 'vitest';
import { toAppConfig } from '../app-config.util';

describe('toAppConfig', () => {
    it('флаг из плоского ответа: boolean или строка; нет ключа — дефолт реестра (выключено)', () => {
        expect(toAppConfig({ zakupkiEnabled: true, storedKeys: ['zakupkiEnabled'] }).zakupkiEnabled).toBe(true);
        expect(toAppConfig({ zakupkiEnabled: 'true' }).zakupkiEnabled).toBe(true);
        expect(toAppConfig({ zakupkiEnabled: 'false' }).zakupkiEnabled).toBe(false);
        expect(toAppConfig({}).zakupkiEnabled).toBe(false);
    });

    it('вкладка «Счета»: ключ konstructorInvoicesEnabled, boolean или строка; нет ключа — выключено', () => {
        expect(toAppConfig({ konstructorInvoicesEnabled: true }).invoicesEnabled).toBe(true);
        expect(toAppConfig({ konstructorInvoicesEnabled: 'true' }).invoicesEnabled).toBe(true);
        expect(toAppConfig({ konstructorInvoicesEnabled: 'false' }).invoicesEnabled).toBe(false);
        expect(toAppConfig({}).invoicesEnabled).toBe(false);
    });

    it('строгость предупреждений: по группе и отделу; нет ключа или незнакомое значение — предупреждения', () => {
        const config = toAppConfig({
            alertLevelFillingSales: 'errors',
            alertLevelLtSales: 'block',
            alertLevelFillingService: 'строго',
        });
        expect(config.alertLevels).toEqual({
            sales: { filling: 'errors', lt: 'block' },
            service: { filling: 'warnings', lt: 'warnings' },
        });
        expect(toAppConfig({}).alertLevels.sales).toEqual({ filling: 'warnings', lt: 'warnings' });
    });

    it('передача в сервис без заявки: ключ supplyLightHandoverEnabled; нет ключа — выключено', () => {
        expect(toAppConfig({ supplyLightHandoverEnabled: true }).lightHandoverEnabled).toBe(true);
        expect(toAppConfig({ supplyLightHandoverEnabled: 'true' }).lightHandoverEnabled).toBe(true);
        expect(toAppConfig({ supplyLightHandoverEnabled: false }).lightHandoverEnabled).toBe(false);
        expect(toAppConfig({}).lightHandoverEnabled).toBe(false);
    });

    it('поиск реквизитов: ключ requisitesLookupEnabled, boolean или строка; нет ключа — выключено', () => {
        expect(toAppConfig({ requisitesLookupEnabled: true }).requisitesLookupEnabled).toBe(true);
        expect(toAppConfig({ requisitesLookupEnabled: 'true' }).requisitesLookupEnabled).toBe(true);
        expect(toAppConfig({ requisitesLookupEnabled: 'false' }).requisitesLookupEnabled).toBe(false);
        expect(toAppConfig({}).requisitesLookupEnabled).toBe(false);
    });
});
