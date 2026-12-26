import { describe, expect, it } from 'vitest';
import type { ConnectionBoardPortal } from '../../model';
import {
    boardView,
    isNewInstall,
    isPortalDone,
    portalBadge,
    portalTitle,
    stepMarks,
    unfinishedPortals,
} from './board.view';

const portal = (
    portalId: number,
    patch: Partial<ConnectionBoardPortal> = {},
): ConnectionBoardPortal => ({
    portalId,
    domain: `p${portalId}.bitrix24.ru`,
    client: { id: 1, name: 'ООО Клиент' },
    origin: 'manual',
    approval: 'not_required',
    steps: [],
    doneCount: 3,
    totalCount: 9,
    nextStep: { code: 'webhook', title: 'Вебхук портала', hint: 'вставьте' },
    updatedAt: null,
    ...patch,
});

const done = (portalId: number) =>
    portal(portalId, { doneCount: 9, nextStep: null });
const install = (portalId: number) =>
    portal(portalId, {
        origin: 'self_installed',
        approval: 'pending',
        client: null,
    });

const ids = (portals: readonly ConnectionBoardPortal[]) =>
    portals.map(({ portalId }) => portalId);

describe('isNewInstall', () => {
    it('только сам установил и ждёт одобрения', () => {
        expect(isNewInstall(install(1))).toBe(true);
        expect(isNewInstall(portal(1, { approval: 'pending' }))).toBe(false);
        expect(
            isNewInstall({ origin: 'self_installed', approval: 'approved' }),
        ).toBe(false);
    });
});

describe('isPortalDone', () => {
    it('готово всё из всех; пустая сводка — не готово', () => {
        expect(isPortalDone(done(1))).toBe(true);
        expect(isPortalDone(portal(1))).toBe(false);
        expect(isPortalDone({ doneCount: 0, totalCount: 0 })).toBe(false);
    });
});

describe('boardView', () => {
    it('новые установки отдельно, готовые внизу, порядок сервера', () => {
        const view = boardView({
            portals: [install(1), done(2), portal(3), portal(4), done(5)],
            clientsWithoutPortal: [],
        });
        expect(ids(view.newInstalls)).toEqual([1]);
        expect(ids(view.portals)).toEqual([3, 4, 2, 5]);
        expect(view.isEmpty).toBe(false);
    });

    it('пустая доска', () => {
        expect(
            boardView({ portals: [], clientsWithoutPortal: [] }).isEmpty,
        ).toBe(true);
    });

    it('только клиенты без портала — доска не пустая', () => {
        const client = {
            clientId: 7,
            name: 'ООО Клиент',
            email: null,
            createdAt: null,
        };
        const view = boardView({ portals: [], clientsWithoutPortal: [client] });
        expect(view.isEmpty).toBe(false);
        expect(view.clients).toEqual([client]);
    });
});

describe('unfinishedPortals', () => {
    it('только со следующим шагом и не больше лимита', () => {
        const portals = [done(1), portal(2), install(3), portal(4)];
        expect(ids(unfinishedPortals(portals, 2))).toEqual([2, 3]);
        expect(unfinishedPortals([done(1)], 5)).toEqual([]);
    });
});

describe('portalTitle', () => {
    it('домен, а без него — номер', () => {
        expect(portalTitle(portal(1))).toBe('p1.bitrix24.ru');
        expect(portalTitle({ portalId: 42, domain: null })).toBe('Портал №42');
    });
});

describe('portalBadge', () => {
    it('отключён и ждёт одобрения; остальные — без значка', () => {
        expect(portalBadge({ approval: 'blocked' })?.label).toBe('Отключён');
        expect(portalBadge({ approval: 'pending' })?.tone).toBe('warning');
        expect(portalBadge({ approval: 'approved' })).toBeNull();
        expect(portalBadge({ approval: 'not_required' })).toBeNull();
    });
});

describe('stepMarks', () => {
    it('подсказка с названием шага и состоянием, цвет по статусу', () => {
        expect(
            stepMarks([
                { code: 'client', status: 'done' },
                { code: 'webhook', status: 'warn' },
            ]),
        ).toEqual([
            {
                code: 'client',
                tone: 'success',
                hint: 'Клиент и портал: готово',
            },
            {
                code: 'webhook',
                tone: 'warning',
                hint: 'Вебхук портала: внимание',
            },
        ]);
    });

    it('ждём клиента — жёлтый, но своими словами', () => {
        expect(
            stepMarks([{ code: 'owner', status: 'warn', waiting: true }]),
        ).toEqual([
            {
                code: 'owner',
                tone: 'warning',
                hint: 'Владелец кабинета: ждём подтверждения',
            },
        ]);
    });

    it('недоступный шаг виден: точка не сливается с карточкой', () => {
        expect(stepMarks([{ code: 'owner', status: 'blocked' }])).toEqual([
            {
                code: 'owner',
                tone: 'neutral',
                hint: 'Владелец кабинета: недоступно',
            },
        ]);
    });

    it('незнакомый шаг — по номеру, без внутреннего кода', () => {
        expect(stepMarks([{ code: 'billing', status: 'todo' }])).toEqual([
            { code: 'billing', tone: 'info', hint: 'Шаг 1: нужно сделать' },
        ]);
    });
});
