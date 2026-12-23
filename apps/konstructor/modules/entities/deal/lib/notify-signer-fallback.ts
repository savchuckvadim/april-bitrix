import { toast } from 'sonner';

/** Текст предупреждения: ответственный сделки не прочитан, документ подписан текущим пользователем. */
export const SIGNER_FALLBACK_NOTICE = 'Ответственный сделки не прочитан — документ подписан вами';

/** Один тост на серию нажатий: повтор того же предупреждения заменяет прежний. */
const SIGNER_FALLBACK_TOAST_ID = 'document-signer-fallback';

/** Ненавязчивое предупреждение о подписи текущим пользователем. */
export const notifySignerFallback = (): void => {
    toast.warning(SIGNER_FALLBACK_NOTICE, { id: SIGNER_FALLBACK_TOAST_ID, duration: 8000 });
};
