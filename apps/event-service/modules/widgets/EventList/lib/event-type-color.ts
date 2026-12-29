import { soft, type LegacyColor } from '@workspace/april-ui';
import { EV_TYPE } from '@/modules/entities/EventTask/types/event-task-type';

const EV_TYPE_COLOR: Record<EV_TYPE, LegacyColor> = {
    [EV_TYPE.CALL]: 'orange',
    [EV_TYPE.PRES]: 'fiolet',
    [EV_TYPE.SS]: 'blue',
    [EV_TYPE.INFO]: 'orange',
    [EV_TYPE.INFO_GARANT]: 'blue',
    [EV_TYPE.COMMER]: 'blue',
    [EV_TYPE.LEARNING_FIRST]: 'fiolet',
    [EV_TYPE.LEARNING]: 'fiolet',
    [EV_TYPE.DOCUMENTS]: 'dark',
    [EV_TYPE.PERE_LONG]: 'grey',
    [EV_TYPE.DEBIT]: 'danger',
    [EV_TYPE.FAIL]: 'danger',
};

export const getEventTypeClass = (type: EV_TYPE): string =>
    `inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${soft(EV_TYPE_COLOR[type] ?? 'blue')}`;
