import { describe, expect, it } from 'vitest';
import type { IBXCompany, IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { documentSignerOf, initialAssigneeStatus, signerPlanOf } from '../utils/document-signer.util';
import { selectDocumentSigner } from '../utils/select-document-signer.util';

/**
 * Правило подписанта документов: сделка есть — её ответственный; сделки нет —
 * текущий пользователь (ответственного компании правило не берёт);
 * ответственный и есть текущий — текущий; не прочитан — текущий.
 */
const user = { ID: '5', NAME: 'Текущий', LAST_NAME: 'Пользователь' } as IBXUser;
const assignee = { ID: '12', NAME: 'Ответственный', LAST_NAME: 'Сделки' } as IBXUser;
const deal = (assigneeId: string) => ({ ID: '700', ASSIGNED_BY_ID: assigneeId }) as unknown as IBXDeal;
const company = { ID: '9', ASSIGNED_BY_ID: '7' } as unknown as IBXCompany;

const started = (dealValue: IBXDeal | null) =>
    appReducer(
        undefined,
        appActions.setAppData({
            domain: 'gsr.bitrix24.ru',
            user,
            deal: dealValue,
            company,
            dealId: dealValue ? 700 : null,
        }),
    );

const signerOf = (app: RootState['app']) => selectDocumentSigner({ app } as RootState);

describe('signerPlanOf', () => {
    it('сделка с другим ответственным — читать его', () => {
        expect(signerPlanOf({ deal: deal('12'), user })).toEqual({ kind: 'assignee', assigneeId: 12 });
    });

    it('сделки нет — текущий пользователь', () => {
        expect(signerPlanOf({ deal: null, user })).toEqual({ kind: 'self' });
    });

    it('ответственный сделки и есть текущий пользователь — читать некого', () => {
        expect(signerPlanOf({ deal: deal('5'), user })).toEqual({ kind: 'self' });
    });

    it('у сделки нет ответственного — текущий пользователь', () => {
        expect(signerPlanOf({ deal: deal(''), user })).toEqual({ kind: 'self' });
    });

    it('чтение нужно только для другого ответственного', () => {
        expect(initialAssigneeStatus({ deal: deal('12'), user })).toBe('loading');
        expect(initialAssigneeStatus({ deal: deal('5'), user })).toBe('none');
        expect(initialAssigneeStatus({ deal: null, user })).toBe('none');
    });
});

describe('documentSignerOf', () => {
    const base = { user, deal: deal('12'), assignedUser: null };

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
        expect(documentSignerOf({ ...base, deal: null, assignedUser: assignee, assigneeStatus: 'ready' })).toBe(user);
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

    it('сделка создана из конструктора на текущего пользователя — подписывает он, чтения нет', () => {
        const app = appReducer(started(null), appActions.setDeal(deal('5')));
        expect(app.bitrix.assigneeStatus).toBe('none');
        expect(signerOf(app)).toBe(user);
    });

    it('новая сделка с другим ответственным — прежний ответственный сброшен, ждём нового', () => {
        const ready = appReducer(started(deal('12')), appActions.assigneeLoaded(assignee));
        const app = appReducer(ready, appActions.setDeal(deal('31')));
        expect(app.bitrix.assigneeStatus).toBe('loading');
        expect(app.bitrix.assignedUser).toBeNull();
        expect(signerOf(app)).toBe(user);
    });
});
