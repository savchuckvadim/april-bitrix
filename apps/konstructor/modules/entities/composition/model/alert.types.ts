/**
 * Строгость предупреждений о составе комплекта. Коды те же, что в настройках
 * портала (`alert_level_*`):
 *  warnings — жёлтым, работа не останавливается;
 *  errors — красным с пульсацией, работа не останавливается;
 *  block — красным с пульсацией, следующие шаги закрыты до исправления.
 */
export type AlertLevel = 'warnings' | 'errors' | 'block';

/** Группа предупреждений со своей строгостью: наполнение и Legal Tech. */
export type AlertGroup = 'filling' | 'lt';

export type AlertLevels = Record<AlertGroup, AlertLevel>;

/** Личный выбор сотрудника по группам; null — как задано на портале. */
export type PersonalAlertLevels = Record<AlertGroup, AlertLevel | null>;

/** Каким цветом показать нарушение: красным с пульсацией или жёлтым. */
export type AlertTone = 'error' | 'warning';

export const DEFAULT_ALERT_LEVELS: AlertLevels = { filling: 'warnings', lt: 'warnings' };

export const NO_PERSONAL_ALERT_LEVELS: PersonalAlertLevels = { filling: null, lt: null };
