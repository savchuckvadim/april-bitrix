import type { HandoverMode, HandoverPrepared, HandoverResult } from '@/modules/entities/service-handover';

/** Менеджер ОС, выбранный в окне Битрикса */
export interface ServiceManager {
    id: number;
    name: string;
    position: string;
}

/** Поля окна передачи */
export interface HandoverForm {
    registrationList: string;
    armIds: string[];
    manager: ServiceManager | null;
    mode: HandoverMode;
}

/** Окно передачи: загрузка данных → форма → отправка → итог */
export type HandoverDialogState =
    | { phase: 'loading' }
    /** Данные окна не загрузились: без них не видно уже созданной сервисной сделки, поэтому не передаём */
    | { phase: 'failed'; error: string }
    | { phase: 'form'; prepared: HandoverPrepared; form: HandoverForm; error: string | null }
    | { phase: 'sending'; prepared: HandoverPrepared; form: HandoverForm }
    | { phase: 'done'; result: HandoverResult; managerName: string };

export type HandoverDialogAction =
    | { type: 'load' }
    | { type: 'loaded'; prepared: HandoverPrepared }
    | { type: 'loadFailed'; error: string }
    | { type: 'change'; patch: Partial<HandoverForm> }
    | { type: 'send' }
    | { type: 'sent'; result: HandoverResult }
    | { type: 'sendFailed'; error: string };
