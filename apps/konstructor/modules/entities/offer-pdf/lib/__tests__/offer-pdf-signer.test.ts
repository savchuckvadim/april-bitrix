import { describe, expect, it } from 'vitest';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { recordOf, variantItems } from '../../../offer-document/lib/__fixtures__/variant-records';
import { rootStateWithVariants } from '../../../offer-document/lib/__fixtures__/variants-state';
import { OFFER_PDF_DEFAULT_SETTINGS } from '../../model/types';
import {
    buildOfferPdfGenerateRequest,
    withOfferPdfManager,
    type OfferPdfRequestOptions,
} from '../build-offer-pdf-request';
import { offerPdfRequestKey } from '../offer-pdf-request-key';

/**
 * PDF-КП: менеджер в подвале и на титуле — ответственный сделки. Пока он не
 * прочитан, превью рисует текущего пользователя; прочитанный ответственный
 * меняет ключ превью (оно перерисуется), а формирование кладёт в запрос
 * менеджера после ожидания (withOfferPdfManager).
 */
const options: OfferPdfRequestOptions = {
    templateCode: 'classic',
    palette: null,
    settings: OFFER_PDF_DEFAULT_SETTINGS,
    letter: { appeal: '', text: '' },
    documentNumber: '',
};

const user = { ID: '5', NAME: 'Пётр', LAST_NAME: 'Открывший' } as IBXUser;
const assignee = { ID: '12', NAME: 'Анна', LAST_NAME: 'Ответственная', EMAIL: 'anna@april.ru' } as IBXUser;
const DEAL = { ID: 129487, TITLE: 'Сделка', ASSIGNED_BY_ID: '12' } as unknown as IBXDeal;

const opened = (): RootState => {
    const base = rootStateWithVariants([recordOf(1, 102, 'buh')], variantItems);
    const { app } = base;
    return {
        ...base,
        app: appReducer(
            app,
            appActions.setAppData({ domain: app.domain, user, deal: DEAL, company: app.bitrix.company, dealId: app.dealId }),
        ),
    };
};

const withAssignee = (state: RootState): RootState => ({
    ...state,
    app: appReducer(state.app, appActions.assigneeLoaded(assignee)),
});

describe('PDF-КП: подписант — ответственный сделки', () => {
    it('ответственный прочитан — в запросе он', () => {
        expect(buildOfferPdfGenerateRequest(withAssignee(opened()), options)?.manager.name).toBe('Анна Ответственная');
    });

    it('пока не прочитан — превью с текущим пользователем; прочитался — ключ превью другой', () => {
        const before = buildOfferPdfGenerateRequest(opened(), options);
        const after = buildOfferPdfGenerateRequest(withAssignee(opened()), options);
        expect(before?.manager.name).toBe('Пётр Открывший');
        expect(offerPdfRequestKey(after!)).not.toBe(offerPdfRequestKey(before!));
    });

    it('формирование заменяет менеджера запроса превью подписантом после ожидания', () => {
        const preview = buildOfferPdfGenerateRequest(opened(), options)!;
        const manager = buildOfferPdfGenerateRequest(withAssignee(opened()), options)!.manager;
        expect(withOfferPdfManager(preview, manager).manager).toEqual(manager);
    });
});
