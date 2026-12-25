import {
    FIRST_LOAD_DELIVERY,
    type FirstLoadDelivery,
} from '@workspace/app-metrics';

/**
 * Как пришли очередные цифры: запрос или сокет отмечают это перед записью в
 * стор, слушатель замера забирает отметку тем же действием.
 */
let noted: FirstLoadDelivery = FIRST_LOAD_DELIVERY.none;

export const noteDelivery = (delivery: FirstLoadDelivery): void => {
    noted = delivery;
};

/** Ответ на POST: первый — готовый, повторный POST поллинга — опрос. */
export const noteResponseDelivery = (poll: boolean | undefined): void =>
    noteDelivery(poll ? FIRST_LOAD_DELIVERY.poll : FIRST_LOAD_DELIVERY.ready);

export const takeDelivery = (): FirstLoadDelivery => {
    const delivery = noted;
    noted = FIRST_LOAD_DELIVERY.none;
    return delivery;
};
