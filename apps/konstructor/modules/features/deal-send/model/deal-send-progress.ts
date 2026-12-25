import { DealSendProgress } from '../lib/send-progress.util';

/**
 * Ход отправок сделки этой сессии: шаг перед документом ждёт по нему, что
 * бэк принял отправку, а не её подтверждения. Сборка отправки — отпечаток того,
 * что она пишет в сделку (dealWritePrintOf). Тесты сбрасывают его reset().
 */
export const dealSendProgress = new DealSendProgress<string>();
