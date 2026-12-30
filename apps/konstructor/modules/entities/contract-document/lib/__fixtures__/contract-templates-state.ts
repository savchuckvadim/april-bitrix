import type { RootState } from '@/modules/app/model/store';
import { contractDocumentActions, contractDocumentReducer } from '../../model/ContractDocumentSlice';
import { contractTemplateKey } from '../contract-template-scope.util';
import { contractTemplateScopesOf } from '../select-contract-template';

/** Что печатает шаблон; не названное — нет. */
export interface TemplateAnswer {
    supportsSpecifications?: boolean;
    supportsGarants?: boolean;
}

type TemplateAction = (key: string) => Parameters<typeof contractDocumentReducer>[1];

/** Одно и то же действие по каждому шаблону, который спрашивает экран. */
const withTemplateAction = (state: RootState, actionOf: TemplateAction): RootState => ({
    ...state,
    contractDocument: contractTemplateScopesOf(state).reduce(
        (document, scope) => contractDocumentReducer(document, actionOf(contractTemplateKey(scope))),
        state.contractDocument,
    ),
});

/** Бэк ответил про шаблоны экрана. */
export const withTemplateAnswer = (
    state: RootState,
    { supportsSpecifications = false, supportsGarants = false }: TemplateAnswer,
): RootState =>
    withTemplateAction(state, key =>
        contractDocumentActions.templateChecked({ key, supportsSpecifications, supportsGarants }),
    );

/** Шаблоны экрана спрошены, ответа ещё нет. */
export const withTemplateChecking = (state: RootState): RootState =>
    withTemplateAction(state, key => contractDocumentActions.templateChecking({ key }));

/** Спросить про шаблоны экрана не удалось. */
export const withTemplateFailure = (state: RootState, error: string): RootState =>
    withTemplateAction(state, key => contractDocumentActions.templateCheckFailed({ key, error }));
