import type { RqLookupParty } from '@/modules/entities/bx-rq/model/dto';
import type { RqFromInnView } from '../lib/rq-from-inn-view.util';

/** Итог поиска по ИНН компании: записи реестра или причина, почему их нет. */
export interface RqFromInnLookup {
    /** Действующие первыми; пусто — данных нет, реквизит заполняется вручную. */
    parties: RqLookupParty[];
    /** Почему данных нет: поиск выключен (null), ничего не найдено, сбой, не ответил. */
    reason: string | null;
}

/** Открытое окно «Реквизиты по ИНН»: что нашлось и что выбрано. */
export interface RqFromInnSession extends RqFromInnLookup {
    /** Выбранная запись (головная или филиал). */
    partyIndex: number;
    /** Выбранный тип клиента (код `op_client_type`); не выбран — null. */
    typeCode: string | null;
}

/**
 * Чем кончилось «Создать»: реквизит сохранён; открыт черновик в окне правки
 * (заполнение вручную или сбой сохранения); остановились с ошибкой, ничего не
 * создано.
 */
export type RqFromInnResult =
    | { kind: 'saved' }
    | { kind: 'draft' }
    | { kind: 'failed'; error: string };

/** Что создать: ИНН компании, найденная запись (или null) и выбранный тип клиента. */
export interface RqFromInnRequest {
    inn: string;
    party: RqLookupParty | null;
    typeCode: string;
}

/** Окно «Реквизиты по ИНН»: что показать и что можно сделать. */
export interface RqFromInnDialogModel extends RqFromInnView {
    /** ИНН компании, как он записан. */
    inn: string;
    saving: boolean;
    /** Остановились до создания (тип клиента не записался и т. п.). */
    error: string | null;
    selectType: (code: string) => void;
    selectParty: (value: string) => void;
    submit: () => void;
    close: () => void;
}
