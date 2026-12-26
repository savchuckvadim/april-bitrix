import { describe, expect, it } from 'vitest';
import type { IBXCompany, IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import {
    documentSignerOf,
    employeeNameOf,
    initialAssigneeStatus,
    isSameSignerPlan,
    signerPlanOf,
} from '../utils/document-signer.util';
import { signerConfirmText } from '../utils/signer-confirm.util';
import { selectDocumentSigner } from '../utils/select-document-signer.util';

/**
 * Правило подписанта документов: сделка есть — её ответственный; сделки нет —
 * текущий пользователь (ответственного компании правило не берёт);
 * ответственный и есть текущий — текущий; сделка задана, но не прочиталась —
 * ответственный неизвестен (запасной ход с подтверждением).
 */
const user = { ID: '5', NAME: 'Текущий', LAST_NAME: 'Пользователь' } as IBXUser;
const assignee = { ID: '12', NAME: 'Ответственный', LAST_NAME: 'Сделки' } as IBXUser;
const deal = (assigneeId: string) => ({ ID: '700', ASSIGNED_BY_ID: assigneeId }) as unknown as IBXDeal;
const company = { ID: '9', ASSIGNED_BY_ID: '7' } as unknown as IBXCompany;

const started = (dealValue: IBXDeal | null, dealId: number | null = dealValue ? 700 : null) =>
    appReducer(
        undefined,
        appActions.setAppData({ domain: 'gsr.bitrix24.ru', user, deal: dealValue, company, dealId }),
    );

const signerOf = (app: RootState['app']) => selectDocumentSigner({ app } as RootState);

describe('signerPlanOf', () => {
    it('сделка с другим ответственным — читать его', () => {
        expect(signerPlanOf({ dealId: 700, deal: deal('12'), user })).toEqual({ kind: 'assignee', assigneeId: 12 });
    });

    it('сделки нет — текущий пользователь', () => {
        expect(signerPlanOf({ dealId: null, deal: null, user })).toEqual({ kind: 'self' });
    });

    it('ответственный сделки и есть текущий пользователь — читать некого', () => {
        expect(signerPlanOf({ dealId: 700, deal: deal('5'), user })).toEqual({ kind: 'self' });
    });

    it('сделка задана, но не прочиталась — ответственный неизвестен', () => {
        expect(signerPlanOf({ dealId: 700, deal: null, user })).toEqual({ kind: 'unknown' });
    });

    it('в сделке нет ответственного — ответственный неизвестен', () => {
        expect(signerPlanOf({ dealId: 700, deal: deal(''), user })).toEqual({ kind: 'unknown' });
    });

    it('статус чтения сразу после того, как сделка стала известна', () => {
        expect(initialAssigneeStatus({ dealId: 700, deal: deal('12'), user })).toBe('loading');
        expect(initialAssigneeStatus({ dealId: 700, deal: deal('5'), user })).toBe('none');
        expect(initialAssigneeStatus({ dealId: null, deal: null, user })).toBe('none');
        expect(initialAssigneeStatus({ dealId: 700, deal: null, user })).toBe('failed');
    });

    it('тот же план — тот же подписант; другая сделка — другой', () => {
        expect(isSameSignerPlan({ kind: 'assignee', assigneeId: 12 }, { kind: 'assignee', assigneeId: 12 })).toBe(true);
        expect(isSameSignerPlan({ kind: 'assignee', assigneeId: 12 }, { kind: 'assignee', assigneeId: 31 })).toBe(false);
        expect(isSameSignerPlan({ kind: 'assignee', assigneeId: 12 }, { kind: 'self' })).toBe(false);
    });
});

describe('documentSignerOf', () => {
    const base = { dealId: 700, user, deal: deal('12'), assignedUser: null };

    it('прочитанный ответственный подписывает документ', () => {
        expect(documentSignerOf({ ...base, assignedUser: assignee, assigneeStatus: 'ready' })).toBe(assignee);
    });

    it('пока читается или не прочитался — текущий пользователь', () => {
        expect(documentSignerOf({ ...base, assigneeStatus: 'loading' })).toBe(user);
        expect(documentSignerOf({ ...base, assigneeStatus: 'failed' })).toBe(user);
    });

    it('прочитан сотрудник другой сделки — текущий пользователь', () => {
        const other = { ...assignee, ID: '44' } as IBXUser;
        expect(documentSignerOf({ ...base, assignedUser: other, assigneeStatus: 'ready' })).toBe(user);
    });

    it('сделки нет — текущий пользователь, даже если ответственный был прочитан раньше', () => {
        expect(
            documentSignerOf({ ...base, dealId: null, deal: null, assignedUser: assignee, assigneeStatus: 'ready' }),
        ).toBe(user);
    });
});

describe('AppSlice: ответственный сделки', () => {
    it('старт в сделке с другим ответственным — ждём чтения, пока подписывает текущий', () => {
        const app = started(deal('12'));
        expect(app.bitrix.assigneeStatus).toBe('loading');
        expect(signerOf(app)).toBe(user);
    });

    it('ответственный прочитан — подписывает он', () => {
        const app = appReducer(started(deal('12')), appActions.assigneeLoaded(assignee));
        expect(app.bitrix.assigneeStatus).toBe('ready');
        expect(signerOf(app)).toBe(assignee);
    });

    it('компания без сделки — текущий пользователь, ответственный компании не берётся', () => {
        const app = started(null);
        expect(app.bitrix.assigneeStatus).toBe('none');
        expect(signerOf(app)).toBe(user);
    });

    it('сделка задана, но не прочиталась — сразу failed: документ спросит подтверждение', () => {
        const app = started(null, 700);
        expect(app.bitrix.assigneeStatus).toBe('failed');
        expect(signerOf(app)).toBe(user);
    });

    it('ответственный сделки и есть текущий — текущий, без чтения', () => {
        const app = started(deal('5'));
        expect(app.bitrix.assigneeStatus).toBe('none');
        expect(signerOf(app)).toBe(user);
    });

    it('ответ по чужому сотруднику (прежняя сделка) не попадает в стор', () => {
        const app = appReducer(started(deal('12')), appActions.assigneeLoaded({ ...assignee, ID: '44' } as IBXUser));
        expect(app.bitrix.assigneeStatus).toBe('loading');
        expect(app.bitrix.assignedUser).toBeNull();
    });

    it('не прочитался — failed, подписывает текущий', () => {
        const app = appReducer(started(deal('12')), appActions.assigneeFailed(12));
        expect(app.bitrix.assigneeStatus).toBe('failed');
        expect(signerOf(app)).toBe(user);
    });

    it('запоздалый сбой параллельного чтения не стирает прочитанного ответственного', () => {
        const ready = appReducer(started(deal('12')), appActions.assigneeLoaded(assignee));
        const app = appReducer(ready, appActions.assigneeFailed(12));
        expect(app.bitrix.assigneeStatus).toBe('ready');
        expect(signerOf(app)).toBe(assignee);
    });

    it('сделка создана из конструктора: её ответственный — создавший её менеджер, до чтения и после', () => {
        const created = appReducer(started(null), appActions.setDealId(700));
        // окна «Документ будет подписан вами» нет: подписант известен без чтения сделки
        expect(created.bitrix.assigneeStatus).toBe('none');
        expect(signerOf(created)).toBe(user);
        const read = appReducer(created, appActions.setDeal(deal('5')));
        expect(read.bitrix.assigneeStatus).toBe('none');
        expect(signerOf(read)).toBe(user);
    });

    it('новая сделка с другим ответственным — прежний ответственный сброшен, ждём нового', () => {
        const ready = appReducer(started(deal('12')), appActions.assigneeLoaded(assignee));
        const app = appReducer(ready, appActions.setDeal(deal('31')));
        expect(app.bitrix.assigneeStatus).toBe('loading');
        expect(app.bitrix.assignedUser).toBeNull();
        expect(signerOf(app)).toBe(user);
    });

    it('окно подписи: открывается с именем и закрывается ответом', () => {
        const opened = appReducer(
            started(deal('12')),
            appActions.signerConfirmOpened({ signerName: 'Текущий Пользователь' }),
        );
        expect(opened.signerConfirm).toEqual({ signerName: 'Текущий Пользователь' });
        expect(appReducer(opened, appActions.signerConfirmAnswered('self')).signerConfirm).toBeNull();
    });
});

describe('тексты подписи', () => {
    it('имя сотрудника — имя и фамилия', () => {
        expect(employeeNameOf(user)).toBe('Текущий Пользователь');
        expect(employeeNameOf(null)).toBe('');
    });

    it('текст окна называет того, кто подпишет', () => {
        expect(signerConfirmText('Пётр Открывший')).toBe(
            'Не удалось прочитать ответственного сделки. Документ будет подписан вами — Пётр Открывший.',
        );
        expect(signerConfirmText('')).toBe('Не удалось прочитать ответственного сделки. Документ будет подписан вами.');
    });
});
