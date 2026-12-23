/** Заголовок окна подписи. */
export const SIGNER_CONFIRM_TITLE = 'Подпись документа';

/**
 * Текст окна подписи: ответственного сделки прочитать не удалось, документ
 * подпишет текущий пользователь. Имени нет — без него.
 */
export const signerConfirmText = (signerName: string): string => {
    const name = signerName.trim();
    return `Не удалось прочитать ответственного сделки. Документ будет подписан вами${name ? ` — ${name}` : ''}.`;
};
