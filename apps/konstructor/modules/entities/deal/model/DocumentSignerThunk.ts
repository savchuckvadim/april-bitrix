import { addListener } from '@reduxjs/toolkit';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions, type SignerConfirmChoice } from '@/modules/app/model/AppSlice';
import type { AppThunk } from '@/modules/app/model/store';
import {
    EMPLOYEE_WAIT_MS,
    readEmployeeWithRetry,
    type EmployeeReadOptions,
} from '../lib/service/employee-read.service';
import {
    employeeNameOf,
    isSameSignerPlan,
    signerPlanOf,
    signerSourceOf,
} from '../lib/utils/document-signer.util';
import { selectDocumentSigner } from '../lib/utils/select-document-signer.util';

/** Почему ответственного прочитать не удалось. */
export type SignerFallbackReason = 'failed' | 'timeout' | 'missing' | 'deal-unread' | 'deal-changed';

/** Итог ожидания подписанта: прочитан (или читать не нужно) либо запасной ход — текущий пользователь. */
export type SignerResult =
    | { kind: 'resolved'; user: IBXUser | null }
    | { kind: 'fallback'; user: IBXUser | null; reason: SignerFallbackReason };

/** Кругов ожидания: первый и ещё один, если сделка сменилась во время ожидания. */
const DEAL_CHANGE_ROUNDS = 2;

/**
 * Подписант перед формированием документа, не дольше общего предела от
 * нажатия (по умолчанию EMPLOYEE_WAIT_MS). Сделки нет или ответственный и есть
 * текущий пользователь — сразу текущий. Ответственный прочитан — сразу он.
 * Читается — ждём того же запроса; не прочитан — читаем ещё раз с повторами;
 * пустой ответ окончательный. Сделка сменилась во время ожидания — один раз
 * ждём ответственного новой сделки. Не вышло (сбой, таймаут, сотрудник не
 * найден, сделка задана, но не прочиталась) — запасной ход: текущий
 * пользователь, его подтверждает менеджер (confirmDocumentSigner).
 */
export const ensureDocumentSigner =
    (options: EmployeeReadOptions = {}): AppThunk<Promise<SignerResult>> =>
    async (dispatch, getState) => {
        const startedAt = Date.now();
        const limitMs = options.timeoutMs ?? EMPLOYEE_WAIT_MS;
        const fallback = (reason: SignerFallbackReason): SignerResult => ({
            kind: 'fallback',
            user: getState().app.bitrix.user,
            reason,
        });
        for (let round = 0; round < DEAL_CHANGE_ROUNDS; round += 1) {
            const plan = signerPlanOf(signerSourceOf(getState().app));
            if (plan.kind === 'self') return { kind: 'resolved', user: selectDocumentSigner(getState()) };
            if (plan.kind === 'unknown') return fallback('deal-unread');
            if (getState().app.bitrix.assigneeStatus === 'ready') {
                return { kind: 'resolved', user: selectDocumentSigner(getState()) };
            }
            const read = await readEmployeeWithRetry(plan.assigneeId, {
                ...options,
                timeoutMs: limitMs - (Date.now() - startedAt),
                force: options.force && round === 0,
            });
            // пока ждали, сделка сменилась: ответ относится к прежней, ждём новую
            if (!isSameSignerPlan(plan, signerPlanOf(signerSourceOf(getState().app)))) continue;
            if (read.kind === 'found') {
                dispatch(appActions.assigneeLoaded(read.user));
                return { kind: 'resolved', user: selectDocumentSigner(getState()) };
            }
            dispatch(appActions.assigneeFailed(plan.assigneeId));
            // параллельное чтение могло успеть, пока это не уложилось
            if (getState().app.bitrix.assigneeStatus === 'ready') {
                return { kind: 'resolved', user: selectDocumentSigner(getState()) };
            }
            return fallback(read.kind);
        }
        return fallback('deal-changed');
    };

/**
 * Окно «Документ будет подписан вами»: открывает его и ждёт ответа менеджера
 * (действие signerConfirmAnswered из окна). Подписка ставится до открытия окна,
 * поэтому ответ не теряется.
 */
export const askSignerFallback =
    (signer: IBXUser | null): AppThunk<Promise<SignerConfirmChoice>> =>
    dispatch =>
        new Promise<SignerConfirmChoice>(resolve => {
            dispatch(
                addListener({
                    actionCreator: appActions.signerConfirmAnswered,
                    effect: (action, listenerApi) => {
                        listenerApi.unsubscribe();
                        resolve(action.payload);
                    },
                }),
            );
            dispatch(appActions.signerConfirmOpened({ signerName: employeeNameOf(signer) }));
        });

/**
 * Подписант с подтверждением запасного хода: ответственный прочитан — он;
 * нет — окно «Не удалось прочитать ответственного сделки. Документ будет
 * подписан вами»: «Повторить» читает ответственного заново (с новым пределом
 * ожидания), «Подписать мной» — подписывает текущий пользователь.
 */
export const confirmDocumentSigner =
    (options: EmployeeReadOptions = {}): AppThunk<Promise<IBXUser | null>> =>
    async dispatch => {
        let force = options.force ?? false;
        for (;;) {
            const result = await dispatch(ensureDocumentSigner({ ...options, force }));
            if (result.kind === 'resolved') return result.user;
            const choice = await dispatch(askSignerFallback(result.user));
            if (choice === 'self') return result.user;
            force = true;
        }
    };
