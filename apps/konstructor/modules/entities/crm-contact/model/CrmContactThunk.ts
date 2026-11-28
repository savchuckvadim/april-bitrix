import {
    applyDraftPatch,
    buildContactCreate,
    buildContactUpdate,
    contactSelect,
    CREATE_CONTACT_RULES,
    EDIT_CONTACT_RULES,
    hasFormErrors,
    isEmptyWrite,
    toCrmContact,
    validateContactDraft,
    type ContactDraft,
    type ContactDraftPatch,
    type ContactOrigin,
} from '@workspace/crm-contacts';
import type { AppThunk } from '@/modules/app/model/store';
import { CrmContactHelper } from '../lib/api/crm-contact-helper';
import {
    contactScopeKey,
    errorText,
    firstFormError,
    hasContactScope,
    hiddenContactsCount,
    isSameContactScope,
    originOfNewContact,
} from '../lib/crm-contact-scope.util';
import { crmContactActions } from './CrmContactSlice';
import { selectCrmContactScope, selectCrmTraitFields } from './selectors';

const helper = new CrmContactHelper();

/** Идущая загрузка: два экрана подряд делят один запрос. */
let inflight: { key: string; promise: Promise<void> } | null = null;

const SAVE_FAILED = 'Не сохранилось: проверьте данные и попробуйте ещё раз';

/**
 * Загрузить контакты сделки и компании: привязки обоих источников, затем
 * контакты по id (больше 50 уходят батчем). Нужен слепок портала: без него не
 * известны ключи признаков, и контакты пришли бы без них. Уже загруженное для
 * той же пары не перечитывается; `force` читает заново.
 */
export const fetchCrmContacts =
    (options: { force?: boolean } = {}): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        if (!state.portal.current) return;

        const scope = selectCrmContactScope(state);
        if (!hasContactScope(scope)) {
            dispatch(crmContactActions.loaded({ items: [], scope, hidden: 0 }));
            return;
        }

        const { status, loadedFor } = state.crmContact;
        if (!options.force && status === 'ready' && isSameContactScope(loadedFor, scope)) return;

        const key = contactScopeKey(scope);
        if (!options.force && inflight?.key === key) return inflight.promise;

        const traitFields = selectCrmTraitFields(state);
        const run = async () => {
            dispatch(crmContactActions.loading());
            try {
                const sources = await helper.loadSources(scope);
                const rows = await helper.listByIds(sources.ids, contactSelect(traitFields));
                const items = rows.map(row =>
                    toCrmContact(row, traitFields, sources.origins[Number(row.ID)] ?? 'company'),
                );
                dispatch(
                    crmContactActions.loaded({
                        items,
                        scope,
                        hidden: hiddenContactsCount(sources.ids.length, rows.length),
                    }),
                );
            } catch (error) {
                console.error('crm-contact: контакты не загружены', error);
                dispatch(crmContactActions.failed(errorText(error, 'Контакты не загружены')));
            }
        };

        const promise = run().finally(() => {
            if (inflight?.key === key) inflight = null;
        });
        inflight = { key, promise };
        return promise;
    };

/**
 * Прочитать один контакт заново и положить в список. Не прочитался (пропали
 * права или запрос упал), список перечитывается целиком: показывать правду
 * важнее. Сама функция не бросает: запись на портале к этому моменту уже
 * сделана, и сообщать о неудаче сохранения из-за неудачного чтения нельзя.
 */
const refreshContact =
    (contactId: number, origin: ContactOrigin): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const traitFields = selectCrmTraitFields(getState());
        try {
            const [row] = await helper.listByIds([contactId], contactSelect(traitFields));
            if (row) {
                dispatch(crmContactActions.upsert(toCrmContact(row, traitFields, origin)));
                return;
            }
        } catch (error) {
            console.error('crm-contact: контакт не перечитан', contactId, error);
        }
        await dispatch(fetchCrmContacts({ force: true }));
    };

/**
 * Создать контакт: `crm.contact.add` с компанией клиента и ответственным,
 * затем `crm.deal.contact.add`. Возвращает, создан ли контакт (окно можно
 * закрывать). Привязка к сделке не удалась после того, как контакт создан:
 * окно закрывается, над списком появляется сообщение (повторное создание
 * плодило бы дубль).
 */
export const createCrmContact =
    (draft: ContactDraft): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        const state = getState();
        const traitFields = selectCrmTraitFields(state);
        const scope = selectCrmContactScope(state);

        const errors = validateContactDraft(draft, CREATE_CONTACT_RULES);
        if (hasFormErrors(errors)) {
            dispatch(crmContactActions.setFormError(firstFormError(errors)));
            return false;
        }

        dispatch(crmContactActions.setFormError(null));
        dispatch(crmContactActions.creatingChanged(true));
        try {
            const fields = buildContactCreate(draft, traitFields, {
                companyId: scope.companyId,
                assignedById: Number(state.app.bitrix.user?.ID) || null,
            });
            const contactId = await helper.create(fields);

            let dealLinked = false;
            if (scope.dealId) {
                try {
                    await helper.linkToDeal(scope.dealId, contactId);
                    dealLinked = true;
                } catch (error) {
                    console.error('crm-contact: контакт не привязан к сделке', contactId, error);
                    dispatch(
                        crmContactActions.setNotice(
                            'Контакт создан, но не добавлен в сделку. Добавьте его в карточке сделки Битрикса.',
                        ),
                    );
                }
            }
            await dispatch(refreshContact(contactId, originOfNewContact(scope, dealLinked)));
            return true;
        } catch (error) {
            console.error('crm-contact: контакт не создан', error);
            dispatch(crmContactActions.setFormError(SAVE_FAILED));
            return false;
        } finally {
            dispatch(crmContactActions.creatingChanged(false));
        }
    };

/** Куда показать отказ: в окно правки или над списком (правка в таблице). */
export type CrmContactSaveTarget = 'form' | 'cell';

/**
 * Очередь записей по контакту: правки одного контакта идут строго друг за
 * другом. Вторая правка читает контакт уже после первой записи и перечитывания,
 * поэтому устаревшее чтение не затирает свежее.
 */
const updateQueues = new Map<number, Promise<unknown>>();

/**
 * Сохранить правку контакта: в Битрикс уходит только изменившееся, контакт
 * перечитывается и заменяет запись в списке. Сохранение пессимистичное: на
 * экране остаётся то, что есть на портале. Правки одного контакта встают в
 * очередь. Возвращает, записалось ли.
 */
export const updateCrmContact =
    (
        contactId: number,
        patch: ContactDraftPatch,
        target: CrmContactSaveTarget,
    ): AppThunk<Promise<boolean>> =>
    dispatch => {
        const previous = updateQueues.get(contactId) ?? Promise.resolve();
        const run = previous.then(() => dispatch(saveContactPatch(contactId, patch, target)));
        // хвост очереди всегда выполняется: сбой одной правки не должен блокировать следующие
        const settled = run.then(
            () => undefined,
            () => undefined,
        );
        updateQueues.set(contactId, settled);
        void settled.then(() => {
            if (updateQueues.get(contactId) === settled) updateQueues.delete(contactId);
        });
        return run;
    };

const saveContactPatch =
    (
        contactId: number,
        patch: ContactDraftPatch,
        target: CrmContactSaveTarget,
    ): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        const state = getState();
        const current = state.crmContact.items.find(item => item.id === contactId);
        if (!current) return false;

        const reject = (message: string): false => {
            if (target === 'form') dispatch(crmContactActions.setFormError(message));
            else {
                dispatch(crmContactActions.setNotice(message));
                dispatch(crmContactActions.saveRejected(contactId));
            }
            return false;
        };

        const errors = validateContactDraft(applyDraftPatch(current, patch), EDIT_CONTACT_RULES);
        if (hasFormErrors(errors)) return reject(firstFormError(errors) ?? SAVE_FAILED);

        const traitFields = selectCrmTraitFields(state);
        const fields = buildContactUpdate(current, patch, traitFields);
        if (isEmptyWrite(fields)) return true;

        dispatch(crmContactActions.setFormError(null));
        dispatch(crmContactActions.setNotice(null));
        dispatch(crmContactActions.savingStarted(contactId));
        try {
            await helper.update(contactId, fields);
            await dispatch(refreshContact(contactId, current.origin));
            return true;
        } catch (error) {
            console.error('crm-contact: контакт не сохранён', contactId, error);
            return reject(SAVE_FAILED);
        } finally {
            dispatch(crmContactActions.savingFinished(contactId));
        }
    };
