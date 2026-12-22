'use client';

import { useQuery } from '@tanstack/react-query';
import { DealStagesHelper } from '../api/deal-stages-helper';

const helper = new DealStagesHelper();

/** Корень ключей пикера стадий. */
export const DEAL_STAGES_KEY = ['portal-deal-stages'] as const;

/**
 * Сколько живой список стадий считается свежим.
 *
 * Каждый запрос — поход в Битрикс портала, а страница настроек открыта
 * подолгу: без этого возврат фокуса в окно перечитывал бы стадии заново.
 * Стадии воронки меняют руками и редко, так что пять минут здесь — не
 * риск увидеть устаревшее, а экономия лимита запросов к порталу.
 */
const STAGES_STALE_MS = 5 * 60 * 1000;

export const dealStagesKey = (
    portalId: number | undefined,
    domain: string | undefined,
) => [...DEAL_STAGES_KEY, 'list', portalId, domain] as const;

/** Когда и как часто ходить за стадиями. */
export interface DealStagesLoadOptions {
    /** false — не грузить вовсе (владелец ещё не открыл выбор). */
    enabled?: boolean;
    /**
     * Повторять ли упавший запрос. Каждый повтор — новое чтение воронки на
     * бэке, даже если браузер уже бросил прошлый.
     */
    retry?: boolean;
}

/**
 * Живые стадии воронки «ОП Основная» портала.
 *
 * `enabled: !!domain` — админский API адресует портал по id, а стадии
 * читает из Битрикса по домену. Портал без домена бэк до Битрикса не
 * доведёт, и запрос вернулся бы ошибкой: лучше не отправлять его вовсе.
 *
 * Воронка не параметризуется: ручка по умолчанию отдаёт «ОП Основную», а
 * настройки со стадией сейчас все про неё. Понадобится другая — сюда
 * добавится аргумент, а в ключ кэша её код.
 */
export const useDealStages = (
    portalId?: number,
    domain?: string,
    options: DealStagesLoadOptions = {},
) =>
    useQuery({
        queryKey: dealStagesKey(portalId, domain),
        queryFn: () => helper.list(portalId as number),
        enabled: (options.enabled ?? true) && !!portalId && !!domain,
        staleTime: STAGES_STALE_MS,
        ...(options.retry === undefined ? {} : { retry: options.retry }),
    });
