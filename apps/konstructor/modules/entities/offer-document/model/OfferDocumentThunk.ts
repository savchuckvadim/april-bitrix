import type { AppThunk } from '@/modules/app/model/store';
import { RqHelper } from '../../bx-rq';
// прямой путь, мимо барреля: нужны только селекторы ИНН
import { selectCurrentInn, selectOtherRequisiteInns } from '../../client-inn/model/selectors';
import { initializeWordTemplates } from '../../offer-template-word';
import { saveSnapshot } from '../../snapshot';
import { OfferDocumentHelper } from '../lib/api/offer-document-helper';
import { buildOfferMultiGenerateRequest, offerWordGenerateBlocker } from '../lib/build-offer-request';
import { resolveRecipientDefaults } from '../lib/document-defaults.util';
import { initialRecipientInn } from '../lib/recipient-inn.util';
import { selectDealInvoiceDefaults, selectDealInvoiceNumberOwner } from '../lib/select-invoice';
import { ensureDocumentManager } from './DocumentManagerThunk';
import { peekInvoiceNumber, takeInvoiceNumber } from './InvoiceNumberThunk';
import { offerDocumentActions } from './OfferDocumentSlice';
import type { OfferRecipientCaseField } from './types';

const helper = new OfferDocumentHelper();
const rqHelper = new RqHelper();

const errorText = (error: unknown, fallback: string): string =>
    error instanceof Error ? error.message : fallback;

/**
 * Дательный падеж для адресата КП («Генеральному директору», «Иванову Ивану
 * Ивановичу»; легаси nameCase/wordCase): склоняет бэк (rq/case с
 * grammaticalCase dative), фронт спрашивает по blur. Ошибка склонения —
 * печатаем как есть, КП не блокируем.
 */
export const declineRecipientCase =
    (field: OfferRecipientCaseField): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const value = getState().offerDocument.recipient[field].trim();
        if (!value) {
            dispatch(offerDocumentActions.setRecipientCase({ field, value: '' }));
            return;
        }
        dispatch(offerDocumentActions.setCaseLoading({ field, loading: true }));
        try {
            const cased = await rqHelper.declineCase(value, field === 'name' ? 'person' : 'word', 'dative');
            // пока ждали ответ, поле могли переписать — старый падеж не нужен
            if (getState().offerDocument.recipient[field].trim() !== value) return;
            dispatch(offerDocumentActions.setRecipientCase({ field, value: cased }));
        } catch (error) {
            console.warn('offer-document: падеж не получен', error);
            dispatch(offerDocumentActions.setRecipientCase({ field, value }));
        } finally {
            dispatch(offerDocumentActions.setCaseLoading({ field, loading: false }));
        }
    };

/**
 * Вход на экран КП: дефолты получателя и счёта из сделки/компании (один раз
 * на сделку), падежи, Word-шаблоны пользователя. Повторный вход ничего не
 * перетирает — менеджер мог уже править шапку. Значение нумератора счёта
 * спрашивается на каждом входе: счётчик мог сдвинуться. ИНН получателя —
 * текущий ИНН клиента (тот же, что в шапке); дальше поле ведёт слушатель
 * `recipient-inn.listener`.
 */
export const initOfferDocument = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const state = getState();
    void dispatch(initializeWordTemplates());
    void dispatch(peekInvoiceNumber({ force: true }));
    if (state.offerDocument.initialized) return;

    const portal = state.portal.current;
    const input = {
        deal: state.app.bitrix.deal,
        company: state.app.bitrix.company,
        dealFields: portal?.bitrixDeal?.bitrixfields ?? null,
        companyFields: portal?.company?.bitrixfields ?? null,
    };
    const recipient = resolveRecipientDefaults(input);
    dispatch(
        offerDocumentActions.setDefaults({
            recipient: {
                ...recipient,
                inn: initialRecipientInn({
                    currentInn: selectCurrentInn(state) ?? null,
                    storedInn: recipient.inn,
                    otherRequisiteInns: selectOtherRequisiteInns(state),
                }),
            },
            invoice: selectDealInvoiceDefaults(state),
            // номер сделки помнит своего поставщика: другому поставщику экран его не покажет
            invoiceNumberProviderId: selectDealInvoiceNumberOwner(state),
        }),
    );
    await Promise.all([dispatch(declineRecipientCase('name')), dispatch(declineRecipientCase('position'))]);
};

/**
 * «Сформировать КП»: подписант (ответственный сделки; пока он читается, КП
 * ждёт) → слепок сделки (чтобы шаблон и сборка пережили уход со страницы) →
 * номер счёта у нумератора, если счёт просят и номер пуст → generate-multi.
 * Тип клиента обязателен (offerGenerateBlocker). В Битриксе ответ —
 * operationId: документы придут в сделку очередью, экран уводит в сделку. Вне
 * Битрикса — ссылки.
 */
export const generateOfferDocument = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
    const state = getState();
    const blocker = offerWordGenerateBlocker(state);
    const request = blocker ? null : buildOfferMultiGenerateRequest(state);
    if (!request) {
        dispatch(offerDocumentActions.generateFailed(blocker ?? 'Нет договора или поставки главной строки'));
        return false;
    }
    dispatch(offerDocumentActions.generateStarted());
    try {
        // менеджер в подписи КП — подписант после ожидания: запрос собран до того, как ответственный прочитан
        const manager = await dispatch(ensureDocumentManager());
        await dispatch(saveSnapshot());
        // номер берём перед самым запросом: сорвавшийся слепок не должен жечь номер нумератора
        const taken = await dispatch(takeInvoiceNumber({ providerId: request.providerId, title: 'Word-документ' }));
        if (taken.error) {
            dispatch(offerDocumentActions.generateFailed(taken.error));
            return false;
        }
        const response = await helper.generate({ ...request, manager, invoice: taken.invoice });
        const result = response.result;
        dispatch(
            offerDocumentActions.generateDone({
                operationId: response.operationId,
                links: result ? [...result.links, ...result.invoiceLinks] : [],
                warnings: result?.warnings ?? [],
            }),
        );
        return true;
    } catch (error) {
        dispatch(offerDocumentActions.generateFailed(errorText(error, 'КП не сформировано')));
        return false;
    }
};
