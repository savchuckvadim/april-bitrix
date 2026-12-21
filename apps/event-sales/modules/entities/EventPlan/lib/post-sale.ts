import type { RootState } from '@/modules/app/model/store';
import { EV_PLAN_CODE, EV_PLAN_PROP } from '../type/event-plan-type';

/** Тип дела постпродажи («Поставка») — код бэка. */
const SUPPLY_EVENT_TYPE = 'supply';

/**
 * Отчёт — постпродажа: планируется «Поставка» или отчитываются по делу
 * поставки. Единственное место правила: его читают и сборка отчёта
 * (поле `isPostSale`), и источник продажи (у постпродажи его нет).
 *
 * Перенос презентации в звонок (build-flow-payload) тип «supply» не
 * трогает, поэтому дело читается как есть.
 */
export const selectIsPostSale = (state: RootState): boolean =>
    state.eventPlan[EV_PLAN_PROP.TYPE].current?.code === EV_PLAN_CODE.SUPPLY ||
    state.eventTask.current?.eventType === SUPPLY_EVENT_TYPE;
