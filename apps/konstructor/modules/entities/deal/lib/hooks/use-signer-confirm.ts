'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { appActions } from '@/modules/app/model/AppSlice';
import { selectSignerConfirm } from '@/modules/app/model/selectors';
import { signerConfirmText } from '../utils/signer-confirm.util';

/** Окно закрывается только кнопками: формирование ждёт одного из двух ответов. */
const keepOpen = (event: Event): void => event.preventDefault();

/**
 * Окно «Документ будет подписан вами»: открыто, пока формирование ждёт ответа
 * (askSignerFallback). «Повторить» — прочитать ответственного ещё раз,
 * «Подписать мной» — подписать текущим пользователем.
 */
export const useSignerConfirm = () => {
    const dispatch = useAppDispatch();
    const confirm = useAppSelector(selectSignerConfirm);
    return {
        open: confirm !== null,
        text: signerConfirmText(confirm?.signerName ?? ''),
        retry: () => dispatch(appActions.signerConfirmAnswered('retry')),
        signSelf: () => dispatch(appActions.signerConfirmAnswered('self')),
        keepOpen,
    };
};
