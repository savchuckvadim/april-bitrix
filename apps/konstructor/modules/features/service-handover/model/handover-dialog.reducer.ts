import type { HandoverPrepared } from '@/modules/entities/service-handover';
import type { HandoverDialogAction, HandoverDialogState, HandoverForm } from './types';

export const INITIAL_HANDOVER_STATE: HandoverDialogState = { phase: 'loading' };

/**
 * Начальные ответы: то, что уже записано в компании и сделке. Менеджера ОС
 * никто заранее не знает, его выбирают в окне. Сервисная сделка со ссылкой на
 * эту продажу обновляется; найденная только по компании может быть другой
 * поставкой, поэтому по умолчанию создаётся новая.
 */
export const initialHandoverForm = (prepared: HandoverPrepared): HandoverForm => ({
    registrationList: prepared.currentRegistrationList ?? '',
    armIds: prepared.complectArmIds,
    manager: null,
    mode: prepared.existingServiceDeal?.matchedBy === 'link' ? 'update' : 'create',
});

/** Переходы окна передачи; действие не из своей фазы состояние не меняет. */
export const handoverDialogReducer = (
    state: HandoverDialogState,
    action: HandoverDialogAction,
): HandoverDialogState => {
    switch (action.type) {
        case 'load':
            return INITIAL_HANDOVER_STATE;
        case 'loaded':
            return {
                phase: 'form',
                prepared: action.prepared,
                form: initialHandoverForm(action.prepared),
                error: null,
            };
        case 'loadFailed':
            return { phase: 'failed', error: action.error };
        case 'change':
            return state.phase === 'form'
                ? { ...state, form: { ...state.form, ...action.patch }, error: null }
                : state;
        case 'send':
            return state.phase === 'form'
                ? { phase: 'sending', prepared: state.prepared, form: state.form }
                : state;
        case 'sent':
            return state.phase === 'sending'
                ? { phase: 'done', result: action.result, managerName: state.form.manager?.name ?? '' }
                : state;
        case 'sendFailed':
            return state.phase === 'sending'
                ? { phase: 'form', prepared: state.prepared, form: state.form, error: action.error }
                : state;
    }
};
