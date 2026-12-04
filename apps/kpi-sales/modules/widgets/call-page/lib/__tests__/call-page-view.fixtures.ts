/**
 * Страница звонка для тестов вида разбора: всё заполнено — оценки,
 * рекомендации, разделы, методика с числами сводки. Каждый тест скрывает
 * своё через `view` или правку полей.
 */
import type {
    CallPageCheckpointDto,
    CallPageDto,
    CallPageMethodologyDto,
    CallPageSectionDto,
} from '@/modules/entities/call-page';
import { CALL_VIEW_DEFAULTS, type CallView } from '@/modules/entities/call-view';

export const section = (patch: Partial<CallPageSectionDto> = {}): CallPageSectionDto => ({
    title: 'Презентация',
    score: 6,
    analysis: 'Показал продукт без выгод.',
    asWas: '«У нас лучшая система»',
    weaknesses: 'Нет связки с потребностью.',
    advice: 'Сначала спросить, что важно клиенту.',
    alternatives: ['«Что для вас главное в системе?»'],
    ...patch,
});

export const checkpoint = (
    patch: Partial<CallPageCheckpointDto> = {},
): CallPageCheckpointDto => ({
    title: 'Выявил потребность',
    status: 'done',
    statusTitle: 'Выполнен',
    mandatory: true,
    quote: null,
    highlightId: null,
    ...patch,
});

/**
 * Пункт методики со значениями, которых тип не обещает: незнакомый статус
 * («disputed», «constructor»), незнакомая окраска («warn»), неизвестный вид
 * пункта. Так проверяется, что страница не падает на ответе более нового
 * сервера, — поэтому приводим явно. Знакомые поля (`kind`, `unchecked`,
 * `disputed` и др.) тип уже знает: для них — `checkpoint()`.
 */
export const rawCheckpoint = (fields: Record<string, unknown>): CallPageCheckpointDto =>
    ({ ...checkpoint(), ...fields }) as unknown as CallPageCheckpointDto;

export const methodology = (
    patch: Partial<CallPageMethodologyDto> = {},
): CallPageMethodologyDto => ({
    title: 'Методика Полянского',
    checkpointsDone: 7,
    checkpointsTotal: 11,
    spiralsNote: 'Полных связок в презентации: 1 из 3 нужных',
    checkpoints: [checkpoint()],
    ...patch,
});

export const callPage = (patch: Partial<CallPageDto> = {}): CallPageDto => ({
    call: {
        managerName: 'Иван Петров',
        startedAt: '2026-11-18T09:00:00.000Z',
        durationSec: 412,
        callTypeTitle: 'Презентация',
        callTypeReason: null,
        hasAudio: false,
        smartUrl: null,
        crmUrl: null,
    },
    score: {
        score: 6,
        weightedScore: 58,
        scriptCompliance: 70,
        explanation: 'Хороший контакт, но презентация без выгод.',
        coachingTitle: 'Срочно на разбор',
        incompleteNote: null,
    },
    summary: 'Клиент спросил про цену, менеджер рассказал о системе.',
    recommendations: ['Перед скидкой выяснить, с чем клиент сравнивает цену.'],
    employeeRecommendations: 'Связку «свойство — выгода» на трёх продуктах.',
    facts: [{ label: 'Следующий шаг', value: 'Встреча в пятницу', tone: 'good' }],
    sections: [section()],
    objections: [],
    methodology: methodology(),
    transcript: [],
    transcriptTimed: false,
    highlights: [],
    ...patch,
});

/** Вид разбора: по умолчанию ничего не скрыто. */
export const callView = (patch: Partial<CallView> = {}): CallView => ({
    ...CALL_VIEW_DEFAULTS,
    ...patch,
});
