import { format } from 'date-fns';

/** Дальше этого срока план считается далёким. */
const FAR_MONTHS = 4;

const DAY_LENGTH = 'yyyy-MM-dd'.length;
const TIME_START = DAY_LENGTH + 1;
const TIME_LENGTH = 'HH:mm'.length;
/** Столько же ставит само поле, когда времени ещё нет. */
const DEFAULT_TIME = '10:00';

const getDay = (value: string): string => value.slice(0, DAY_LENGTH);

const getTime = (value: string): string =>
    value.slice(TIME_START, TIME_START + TIME_LENGTH);

/** У новой формы срок — сейчас, свой менеджер ставит сам. */
export const getInitialPlanDate = (now = new Date()): string =>
    format(now, 'yyyy-MM-dd HH:mm');

/** Считаем календарными месяцами, а не днями — так делала и старая форма. */
export const isFarDate = (value: string, now = new Date()): boolean => {
    const date = new Date(value);
    const months =
        (date.getFullYear() - now.getFullYear()) * 12 +
        date.getMonth() -
        now.getMonth();
    return Math.abs(months) > FAR_MONTHS;
};

/** Поле пишет `yyyy-MM-dd HH:mm`, в плане и в отчёте день и время через «T». */
export const toPlanDate = (picked: string): string => picked.replace(' ', 'T');

/** Сменить день, время оставить прежним. */
export const withDay = (current: string, day: string): string =>
    `${day}T${getTime(current) || DEFAULT_TIME}`;

/** Поменялось только время: день тот же или его ещё не было. */
export const isTimeChange = (current: string, picked: string): boolean =>
    !getDay(current) || getDay(current) === getDay(picked);
