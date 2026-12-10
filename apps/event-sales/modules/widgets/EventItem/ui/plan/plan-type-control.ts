import type { EventPlanCall } from '@/modules/entities/EventPlan';

/** Общие пропсы видов выбора типа планируемого события (кнопки, список). */
export interface PlanTypeControlProps {
    items: EventPlanCall[];
    /** id выбранного типа строкой; пусто — тип не выбран. */
    value: string | undefined;
    onChange: (value: string) => void;
    /** id подписи над контролом — для aria-labelledby. */
    labelId?: string;
}
