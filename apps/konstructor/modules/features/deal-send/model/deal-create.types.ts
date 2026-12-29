import type { SnapshotBody } from '@/modules/entities/snapshot';
import type { DealSendRequest, DealSendResponse } from '../lib/build-deal-send.util';

/**
 * Формы ручки `POST konstructor/deal-send/background`. В клиенте orval её ещё
 * нет: после генерации с прода имена остаются, меняется только их источник.
 */

/** Новая сделка фоном: тело обычной отправки без адреса и сборка конструктора. */
export interface DealCreateRequest extends Omit<DealSendRequest, 'dealId' | 'target' | 'requestKey'> {
    /** Ключ нажатия «Создать сделку»: повтор с ним второй сделки не заводит */
    requestKey: string;
    /** Сборку бэк сохранит под сделкой, как только та появится */
    snapshot: SnapshotBody | null;
}

/** Создание принято: номер сделки отдаст статус задания. */
export interface DealCreateAccepted extends Pick<DealSendResponse, 'skipped' | 'warnings'> {
    operationId: string;
}

/** Отправка принята, номер сделки известен. */
export interface DealSendAccepted extends DealSendResponse {
    /** Новую сделку уже сохранили позже этой отправки: сборка в ней новее своей */
    isSuperseded?: boolean;
}
