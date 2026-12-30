import type { AppThunk, RootState } from '@/modules/app/model/store';
import { requestErrorText } from '@/modules/shared/lib/request-error.util';
import { saveSnapshot } from '../../snapshot';
import { ContractDocumentHelper } from '../lib/api/contract-document-helper';
import { contractDocumentActions } from './ContractDocumentSlice';
import type { ContractGenerateRequest } from './dto';

const helper = new ContractDocumentHelper();

export interface ContractRun {
    /** Почему договор сейчас не собрать; null — можно */
    blockerOf: (state: RootState) => string | null;
    /** Запрос по состоянию; null — в сборке нет договора или поставки */
    buildRequest: (state: RootState) => ContractGenerateRequest | null;
}

/**
 * Один договор экрана: слепок сделки → `contract/generate` (DOCX + комментарий
 * в таймлайн) → ссылка или ошибка в `contractDocument.generate`. Так
 * формируются договор по открытой сборке и общий договор на все варианты.
 */
export const runContractRequest =
    ({ blockerOf, buildRequest }: ContractRun): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        const state = getState();
        const blocker = blockerOf(state);
        if (blocker) {
            dispatch(contractDocumentActions.generateFailed(blocker));
            return false;
        }
        const request = buildRequest(state);
        if (!request) {
            dispatch(contractDocumentActions.generateFailed('Нет договора или поставки главной строки'));
            return false;
        }
        dispatch(contractDocumentActions.generateStarted());
        // поставщик, с реквизитами которого печатается договор
        const providerId = state.documentProvider.current?.id ?? null;
        try {
            await dispatch(saveSnapshot());
            const response = await helper.generate(request);
            dispatch(
                contractDocumentActions.generateDone({
                    link: response.link,
                    documentName: response.documentName,
                    savedToDisk: response.savedToDisk,
                }),
            );
            // поставщика сменили, пока договор формировался: готовый результат — прежнего поставщика
            if ((getState().documentProvider.current?.id ?? null) !== providerId) {
                dispatch(contractDocumentActions.generateStale());
            }
            return true;
        } catch (error) {
            dispatch(contractDocumentActions.generateFailed(requestErrorText(error, 'договор не сформирован')));
            return false;
        }
    };
