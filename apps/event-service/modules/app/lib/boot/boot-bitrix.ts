import { Bitrix, isDetailTabPlacement } from '@workspace/bitrix';
import type { BXUser } from '@workspace/bx';
import {
    TESTING_DOMAIN,
    TESTING_PLACEMENT,
    TESTING_USER,
} from '../../consts/app-global';
import type { OpenedPlacement } from '../placement/placement-target';
import { fitFrame } from '../utills/fit-frame';

export interface BitrixSession {
    domain: string;
    /** `null` — Битрикс не отдал сотрудника: от чужого имени не работаем. */
    user: BXUser | null;
    placement: OpenedPlacement;
    isDetailTab: boolean;
}

/** Настраиваемое дело открывается в слайдере: его размер не трогаем. */
const PLACEMENT_WITHOUT_FIT = 'DEFAULT';

/**
 * Поднять связь с Битриксом. Тестовые портал и сотрудник остаются только вне
 * фрейма, для разработки: во фрейме `strictUser` их не подставляет.
 */
export const bootBitrix = async (): Promise<BitrixSession> => {
    const { api } = await Bitrix.start(TESTING_DOMAIN, TESTING_USER, {
        strictUser: true,
    });
    const { domain, user } = api.getInitializedData();
    const placement = api.getPlacement() ?? TESTING_PLACEMENT;

    if (placement.placement !== PLACEMENT_WITHOUT_FIT) await fitFrame();

    return {
        domain,
        user: user?.ID ? (user as unknown as BXUser) : null,
        placement,
        isDetailTab: isDetailTabPlacement(placement.placement),
    };
};
