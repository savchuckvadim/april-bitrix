/**
 * Подпись цитаты пункта методики и критерия цели. У невыполненного цитата —
 * не доказательство, а ближайшее место в разговоре: так и подписываем. У
 * выполненных, спорных и прочих — без подписи, как раньше. Чистые функции.
 */
import {
    isCallPageCheckpointTone,
    type CallPageCheckpointDto,
    type CallPageGoalCriterionDto,
} from '@/modules/entities/call-page';
import { CALL_PAGE_CARDS_TEXT } from './call-page-cards.texts';

/** Пункт пропущен — подпись «Ближайшее место в разговоре:»; иначе null. */
export const checkpointQuoteCaption = (
    checkpoint: Pick<CallPageCheckpointDto, 'status'>,
): string | null => (checkpoint.status === 'missed' ? CALL_PAGE_CARDS_TEXT.nearestQuote : null);

/**
 * Критерий не выполнен — та же подпись. Окраска с сервера главнее; её нет
 * или она незнакомая — по «выполнен» (false — не выполнен).
 */
export const criterionQuoteCaption = (
    criterion: Pick<CallPageGoalCriterionDto, 'tone' | 'met'>,
): string | null => {
    const missed = isCallPageCheckpointTone(criterion.tone)
        ? criterion.tone === 'bad'
        : criterion.met === false;
    return missed ? CALL_PAGE_CARDS_TEXT.nearestQuote : null;
};
