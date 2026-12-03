/**
 * Как читать вердикт пункта методики: проверка или ошибка, о клиенте или о
 * менеджере, надёжен ли вердикт. Нет поля — значение по умолчанию сервера:
 * проверка, о менеджере, проверен, не спорный. Чистые функции.
 */
import type { CallPageCheckpointDto } from '@/modules/entities/call-page';

type VerdictFields = Pick<
    CallPageCheckpointDto,
    'status' | 'kind' | 'subject' | 'unchecked' | 'disputed' | 'dependsOnDisputed'
>;

/** Пункт-ошибка: «выполнен» значит «ошибка допущена». */
export const isErrorCheckpoint = (checkpoint: Pick<VerdictFields, 'kind'>): boolean =>
    checkpoint.kind === 'error';

/** Пункт о клиенте: подтверждается словами клиента. */
export const isClientCheckpoint = (checkpoint: Pick<VerdictFields, 'subject'>): boolean =>
    checkpoint.subject === 'client';

/**
 * Вердикт известен: пункт проверен, не спорный, не зависит от спорного и
 * относится к звонку (выполнен или пропущен).
 */
export const isVerdictKnown = (checkpoint: VerdictFields): boolean =>
    checkpoint.unchecked !== true &&
    checkpoint.disputed !== true &&
    checkpoint.dependsOnDisputed !== true &&
    (checkpoint.status === 'done' || checkpoint.status === 'missed');
