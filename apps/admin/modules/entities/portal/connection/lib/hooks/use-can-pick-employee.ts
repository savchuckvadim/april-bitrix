'use client';

import { canPickEmployee } from '../view/connection-wizard.view';
import { useConnectionFlow } from './use-connection-flow';

/**
 * Можно ли сейчас выбирать сотрудника Битрикс24: без вебхука портал список
 * не отдаст. Пока сводка шагов едет — нельзя.
 */
export const useCanPickEmployee = (portalId: number): boolean =>
    canPickEmployee(useConnectionFlow(portalId).steps);
