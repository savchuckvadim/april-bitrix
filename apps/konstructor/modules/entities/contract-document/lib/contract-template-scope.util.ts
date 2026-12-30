import type { ContractTemplateScope } from '../model/dto';

/** Ключ шаблона в состоянии: одинаковые признаки выбора дают один и тот же шаблон. */
export const contractTemplateKey = (scope: ContractTemplateScope): string =>
    [scope.domain, scope.providerId, scope.contractType, scope.clientType, scope.supplyType ?? ''].join('|');
