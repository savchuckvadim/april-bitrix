/**
 * Раскладка «от цели» для тестов: цель из двух уровней с главным проколом
 * на младшем, пункты методики с группами и бейджами. Каждый тест правит
 * своё через patch.
 */
import type {
    CallPageCheckpointDto,
    CallPageGoalCriterionDto,
    CallPageGoalDto,
    CallPageGoalFailureDto,
    CallPageGoalLevelDto,
    CallPageMethodologyDto,
    CallPageMethodologyGroupDto,
} from '@/modules/entities/call-page';
import { checkpoint, methodology } from './call-page-view.fixtures';

export const criterion = (
    patch: Partial<CallPageGoalCriterionDto> = {},
): CallPageGoalCriterionDto => ({
    title: 'Клиент знает цену',
    met: true,
    tone: 'good',
    quote: 'Сто сорок две тысячи в год',
    highlightId: 'methodology-2',
    mainFailure: false,
    ...patch,
});

/** Старший уровень: не достигнут, критерии свёрнуты (прокол — на младшем). */
export const maxLevel = (patch: Partial<CallPageGoalLevelDto> = {}): CallPageGoalLevelDto => ({
    code: 'max',
    title: 'Цель-максимум',
    text: 'Договор и счёт отправляем, клиент назвал дату оплаты',
    achieved: false,
    tone: 'bad',
    statusTitle: 'не достигнута',
    met: 2,
    total: 4,
    criteria: [
        criterion({ title: 'Дата оплаты названа', met: false, tone: 'bad', quote: null }),
        criterion({ title: 'Договор отправлен', met: null, tone: 'neutral', quote: null }),
    ],
    ...patch,
});

/** Младший уровень: не достигнут, второй критерий — главный прокол. */
export const minLevel = (patch: Partial<CallPageGoalLevelDto> = {}): CallPageGoalLevelDto => ({
    code: 'min',
    title: 'Цель-минимум',
    text: 'Предложение рассматривают',
    achieved: false,
    tone: 'bad',
    statusTitle: 'не достигнута',
    met: 4,
    total: 6,
    criteria: [
        criterion(),
        criterion({
            title: 'Клиент обещал ответ на следующем звонке',
            met: false,
            tone: 'bad',
            quote: 'Наберу вас на следующей неделе',
            highlightId: 'methodology-5',
            mainFailure: true,
        }),
    ],
    ...patch,
});

export const failure = (patch: Partial<CallPageGoalFailureDto> = {}): CallPageGoalFailureDto => ({
    levelCode: 'min',
    levelTitle: 'Цель-минимум',
    text: 'Не договорился, что клиент ответит на следующем звонке',
    causes: [
        {
            text: 'Не спросил, когда директор примет решение',
            quote: 'Покажу директору',
            highlightId: 'methodology-4',
        },
        { text: 'Не выяснил бюджет', quote: null, highlightId: null },
    ],
    circumstances: false,
    ...patch,
});

export const goal = (patch: Partial<CallPageGoalDto> = {}): CallPageGoalDto => ({
    title: 'Цель презентации',
    tone: 'bad',
    statusTitle: 'Цель не достигнута',
    levels: [maxLevel(), minLevel()],
    mainFailure: failure(),
    ...patch,
});

/** Пункты с группами и бейджами: по одному на каждый случай плашки. */
export const goalCheckpoints = (): CallPageCheckpointDto[] => [
    checkpoint({
        title: 'Выяснил рабочие задачи клиента',
        group: 'needs',
        badge: 'Выяснил задачи',
        highlightId: 'methodology-1',
    }),
    checkpoint({
        title: 'Назвал цену с выгодой',
        group: 'needs',
        badge: 'Цена с выгодой',
        status: 'missed',
        statusTitle: 'Пропущен',
    }),
    checkpoint({
        title: 'Клиент хочет работать с нами',
        group: 'client',
        subject: 'client',
        badge: 'Хочет работать с нами',
        mandatory: false,
    }),
    checkpoint({
        title: 'Перебивал клиента',
        group: 'errors',
        kind: 'error',
        badge: 'Перебивал',
        statusTitle: 'Ошибка допущена',
        tone: 'bad',
    }),
    checkpoint({ title: 'Поблагодарил за время', mandatory: false }),
];

/** Группы: у «errors» нет названия — она уходит в «Прочие пункты». */
export const goalGroups = (): CallPageMethodologyGroupDto[] => [
    { code: 'needs', title: 'Выяснение задач' },
    { code: 'client', title: 'Слова клиента' },
    { code: 'errors', title: null },
];

/** Методика раскладки «от цели»: цель, группы, пункты с бейджами. */
export const goalMethodology = (
    patch: Partial<CallPageMethodologyDto> = {},
): CallPageMethodologyDto =>
    methodology({
        checkpoints: goalCheckpoints(),
        groups: goalGroups(),
        goal: goal(),
        ...patch,
    });
