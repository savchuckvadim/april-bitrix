/**
 * crm.deal.contact.add в батче: команда копит ту же структуру, что и
 * одиночный вызов; вместо id контакта допустима ссылка `$result[cmd]` на
 * контакт, созданный соседней командой.
 */
import { describe, expect, it } from 'vitest';
import { BxDealBatchService } from '../services/bx-deal.batch.service';
import { createFakeBxApi } from '../../../__tests__/fake-bx-api';

describe('BxDealBatchService.contactAdd', () => {
    it('копит crm.deal.contact.add с CONTACT_ID в fields', () => {
        const fake = createFakeBxApi();
        const service = new BxDealBatchService();
        service.init(fake.api);

        service.contactAdd('link_contact', 28073, 267563);

        expect(fake.calls).toEqual([
            {
                kind: 'batch',
                cmd: 'link_contact',
                namespace: 'crm',
                entity: 'deal',
                method: 'contact.add',
                data: { id: 28073, fields: { CONTACT_ID: 267563 } },
            },
        ]);
    });

    it('принимает ссылку на результат команды создания контакта', () => {
        const fake = createFakeBxApi();
        const service = new BxDealBatchService();
        service.init(fake.api);

        service.contactAdd('link_contact', 5, '$result[create_contact]');

        expect(fake.calls[0]?.data).toEqual({
            id: 5,
            fields: { CONTACT_ID: '$result[create_contact]' },
        });
    });
});
