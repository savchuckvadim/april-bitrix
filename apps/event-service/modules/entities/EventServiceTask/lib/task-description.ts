import type { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import {
    COMMUNICATION_INITIATIVE,
    COMMUNICATION_INITIATIVE_NAMES,
    COMMUNICATION_TYPE,
    COMMUNICATION_TYPE_NAME,
} from '@/modules/features/Communication/type/communications-type';

type TaskCommunication = Pick<EventTask, 'initiative' | 'communicationType'>;

const SIGNAL_COMMUNICATION: TaskCommunication = {
    initiative: COMMUNICATION_INITIATIVE.CLIENT,
    communicationType: COMMUNICATION_TYPE.SS,
};

/** Значение строки «Подпись: значение» из описания задачи. */
const getLineValue = (description: string, label: string): string | undefined =>
    description.match(new RegExp(`${label}:\\s*(.+)`))?.[1].trim();

/** Код по русскому названию: ключи обоих перечислений совпадают. */
const getCodeByName = <T extends string>(
    codes: Record<string, T>,
    names: Record<string, string>,
    name: string | undefined,
): T | undefined =>
    codes[Object.keys(names).find(key => names[key] === name) ?? ''];

/** Кто и как должен был связаться — бэк пишет это в описание задачи. */
export const parseTaskDescription = (
    description: string | null | undefined,
    isSignal: boolean,
): TaskCommunication => {
    if (isSignal) return SIGNAL_COMMUNICATION;

    const text = description ?? '';
    return {
        initiative:
            getCodeByName(
                COMMUNICATION_INITIATIVE,
                COMMUNICATION_INITIATIVE_NAMES,
                getLineValue(text, 'Инициатива'),
            ) ?? COMMUNICATION_INITIATIVE.MANAGER,
        communicationType:
            getCodeByName(
                COMMUNICATION_TYPE,
                COMMUNICATION_TYPE_NAME,
                getLineValue(text, 'Тип коммуникации'),
            ) ?? COMMUNICATION_TYPE.CALL,
    };
};
