import type { StepNavItem } from '@workspace/april-ui/navigation';
import { CONNECTION_STEP_PARAM } from '../../consts/step-param.const';
import { CONNECTION_STEP_TEXT } from '../../consts/connection-steps.const';
import {
    CONNECTION_OPTIONAL_STEPS,
    CONNECTION_STEP_CODES,
    type ConnectionOrigin,
    type ConnectionStepCode,
} from '../../model';
import { isWaitingStep, type ConnectionStepView } from './connection-flow.view';

/** Знает ли админка такой шаг. Сервер может прислать и новый код. */
export const isConnectionStepCode = (
    code: string,
): code is ConnectionStepCode =>
    CONNECTION_STEP_CODES.some(known => known === code);

/** Подпись шага в полосе; у незнакомого шага — название от сервера. */
export const stepShortTitle = (
    step: Pick<ConnectionStepView, 'code' | 'title'>,
): string =>
    isConnectionStepCode(step.code)
        ? CONNECTION_STEP_TEXT[step.code].short
        : step.title;

/** Что делается на шаге; про незнакомый шаг админка ничего не знает. */
export const stepDescription = (code: string): string | null =>
    isConnectionStepCode(code) ? CONNECTION_STEP_TEXT[code].description : null;

export const findStep = <T extends { code: string }>(
    steps: readonly T[],
    code: string,
): T | null => steps.find(step => step.code === code) ?? null;

const WEBHOOK_STEP: ConnectionStepCode = 'webhook';

/**
 * Отдаст ли портал список сотрудников: вебхук задан или бэкенд ходит через
 * приложение (тогда у шага «Внимание»). Сводки нет — считаем, что нет.
 */
export const canPickEmployee = (
    steps: readonly Pick<ConnectionStepView, 'code' | 'status'>[],
): boolean => {
    const status = findStep(steps, WEBHOOK_STEP)?.status;
    return status === 'done' || status === 'warn';
};

/**
 * С какого шага продолжить — то же правило, что у «Продолжить» на доске:
 * первый не сделанный обязательный; где ждём клиента — только если других
 * обязательных не осталось. Шаг по желанию — последним.
 */
const stepToContinue = (
    steps: readonly ConnectionStepView[],
): ConnectionStepView | undefined => {
    const undone = steps.filter(
        step => step.status !== null && step.status !== 'done',
    );
    const required = undone.filter(
        step => !CONNECTION_OPTIONAL_STEPS.includes(step.code),
    );
    return (
        required.find(step => !isWaitingStep(step)) ?? required[0] ?? undone[0]
    );
};

/**
 * Какой шаг открыт: из адреса, если такой есть в списке, иначе тот, с
 * которого продолжить. Всё сделано или статусов нет — первый.
 */
export const currentStepCode = (
    steps: readonly ConnectionStepView[],
    fromUrl: string | null,
): string | null => {
    if (fromUrl && findStep(steps, fromUrl)) return fromUrl;
    return (stepToContinue(steps) ?? steps[0])?.code ?? null;
};

/**
 * Полоса шагов: сделанные — с галкой, текущий подсвечен. Состояний
 * «внимание», «ждём» и «недоступно» у полосы нет, их показывают карточка
 * шага и строки под полосой ({@link attentionTitles}, {@link waitingTitles}).
 */
export const wizardNavItems = (
    steps: readonly ConnectionStepView[],
    current: string | null,
): StepNavItem[] =>
    steps.map(step => ({
        code: step.code,
        label: stepShortTitle(step),
        state:
            step.code === current
                ? 'current'
                : step.status === 'done'
                  ? 'done'
                  : 'upcoming',
    }));

/** Подписи шагов с замечанием — чтобы их было видно с любого шага. */
export const attentionTitles = (
    steps: readonly ConnectionStepView[],
): string[] =>
    steps
        .filter(step => step.status === 'warn' && !isWaitingStep(step))
        .map(stepShortTitle);

/** Подписи шагов, где своё сделали и ждём клиента. */
export const waitingTitles = (steps: readonly ConnectionStepView[]): string[] =>
    steps.filter(isWaitingStep).map(stepShortTitle);

export interface StepNeighbours {
    prev: string | null;
    next: string | null;
}

/** Коды соседних шагов для кнопок «Назад» и «Дальше». */
export const neighbourSteps = (
    steps: readonly { code: string }[],
    current: string,
): StepNeighbours => {
    const index = steps.findIndex(step => step.code === current);
    if (index < 0) return { prev: null, next: null };
    return {
        prev: steps[index - 1]?.code ?? null,
        next: steps[index + 1]?.code ?? null,
    };
};

/** Адрес той же страницы с другим шагом; остальные параметры сохраняются. */
export const stepHref = (
    pathname: string,
    search: string,
    code: string,
): string => {
    const params = new URLSearchParams(search);
    params.set(CONNECTION_STEP_PARAM, code);
    return `${pathname}?${params.toString()}`;
};

/**
 * Какая отметка доступна на шаге «Поля, смарт-процессы и справочники».
 * Отмечает человек только у портала, заведённого в админке: у портала из
 * установки состояние знает сервер.
 */
export const entitiesMarkAction = (
    origin: ConnectionOrigin | null,
    status: string | null,
): 'mark' | 'unmark' | null => {
    if (origin !== 'manual' || status === null) return null;
    return status === 'done' ? 'unmark' : 'mark';
};
