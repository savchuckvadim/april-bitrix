import { Bitrix } from '@workspace/bitrix';
import { TESTING_PLACEMENT } from '../../consts/app-global';

/**
 * Настоящее место, из которого открыли приложение; пустая строка — связи с
 * Битриксом ещё нет.
 *
 * Стор для этого не годится: там лежит место для отчёта, и задача, сделка и
 * карточка звонка в нём уже заменены компанией.
 */
export const getOpenedPlace = (): string => {
    const api = Bitrix.getService()?.api;
    if (!api) return '';
    return (api.getPlacement() ?? TESTING_PLACEMENT).placement ?? '';
};
