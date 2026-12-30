import type { AppThunk } from '@/modules/app/model/store';
import { requestErrorText } from '@/modules/shared/lib/request-error.util';
import { settleWithin } from '@/modules/shared/lib/settle-within.util';
import { ContractDocumentHelper } from '../lib/api/contract-document-helper';
import { contractTemplateKey } from '../lib/contract-template-scope.util';
import { contractTemplateScopesOf } from '../lib/select-contract-template';
import { contractDocumentActions } from './ContractDocumentSlice';

const helper = new ContractDocumentHelper();

/** Сколько кнопка общего договора ждёт ответа о шаблоне; дальше отказать может сам бэк. */
const TEMPLATE_TIMEOUT_MS = 10_000;

const CHECK_FAILED = 'Не удалось проверить шаблон договора';

/**
 * Спрашивает бэк, что печатают шаблоны договоров экрана: несколько
 * спецификаций и блоки по Гарантам. Вызывается на каждом входе на экран:
 * шаблон в админке могли заменить. Сбой и долгое молчание бэка договор не
 * останавливают.
 */
export const checkContractTemplates = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const scopes = contractTemplateScopesOf(getState());
    await Promise.all(
        scopes.map(async scope => {
            const key = contractTemplateKey(scope);
            dispatch(contractDocumentActions.templateChecking({ key }));
            try {
                const settled = await settleWithin(helper.templateCapabilities(scope), TEMPLATE_TIMEOUT_MS);
                if (settled.timedOut) {
                    dispatch(contractDocumentActions.templateCheckFailed({ key, error: CHECK_FAILED }));
                    return;
                }
                const { supportsSpecifications, supportsGarants } = settled.value;
                dispatch(contractDocumentActions.templateChecked({ key, supportsSpecifications, supportsGarants }));
            } catch (error) {
                dispatch(
                    contractDocumentActions.templateCheckFailed({ key, error: requestErrorText(error, CHECK_FAILED) }),
                );
            }
        }),
    );
};
