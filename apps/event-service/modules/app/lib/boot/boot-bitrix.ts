import { Bitrix, isDetailTabPlacement } from '@workspace/bitrix';
import type { BXUser } from '@workspace/bx';
import {
    TESTING_DOMAIN,
    TESTING_PLACEMENT,
    TESTING_USER,
} from '../../consts/app-global';
import type { OpenedPlacement } from '../placement/placement-target';

export interface BitrixSession {
    domain: string;
    /** `null` — Битрикс не отдал сотрудника: от чужого имени не работаем. */
    user: BXUser | null;
    placement: OpenedPlacement;
    isDetailTab: boolean;
}

/**
 * Поднять связь с Битриксом; `null` — приложение открыто не из Битрикса.
 * Тестовые портал и сотрудник — только для разработки, во фрейме их не
 * подставляет `strictUser`.
 */
export const bootBitrix = async (): Promise<BitrixSession | null> => {
    const { api } = await Bitrix.start(TESTING_DOMAIN, TESTING_USER, {
        strictUser: true,
    });
    const { domain, user, inFrame } = api.getInitializedData();
    if (!inFrame && process.env.NODE_ENV === 'production') return null;

    const placement = api.getPlacement() ?? TESTING_PLACEMENT;

    return {
        domain,
        user: user?.ID ? (user as unknown as BXUser) : null,
        placement,
        isDetailTab: isDetailTabPlacement(placement.placement),
    };
};
