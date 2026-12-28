import type { RootState } from '@/modules/app/model/store';
import { buildInitSupplyRequest, supplyFilesOf } from '../../supply-report-document';
import type { HandoverInput, HandoverRequest } from '../model/types';

/**
 * Запрос передачи: то же содержание, что у заявки RPA (init-supply), и ответы
 * менеджера из окна. Главную строку не разобрать по каталогу — null.
 */
export const buildHandoverRequest = (state: RootState, input: HandoverInput): HandoverRequest | null => {
    const supply = buildInitSupplyRequest(state, input.reportFile, supplyFilesOf(state));
    if (!supply) return null;
    return {
        ...supply,
        clientArmId: input.registrationList.trim(),
        complectArmIds: input.armIds,
        managerOsId: input.managerId,
        operationId: input.operationId,
        mode: input.mode,
        knownServiceDealId: input.knownServiceDealId,
        ...(input.mode === 'update' && input.knownServiceDealId ? { targetDealId: input.knownServiceDealId } : {}),
    };
};
