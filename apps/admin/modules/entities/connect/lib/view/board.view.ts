import type { Tone } from '@workspace/april-ui/tones';
import { CONNECTION_STEP_TEXT } from '@/modules/entities/portal/connection/consts/connection-steps.const';
import { stepStatusView } from '@/modules/entities/portal/connection/lib/view/connection-flow.view';
import { isConnectionStepCode } from '@/modules/entities/portal/connection/lib/view/connection-wizard.view';
import { BOARD_TEXT as TEXT } from '../../consts/connect.const';
import type {
    ConnectionBoard,
    ConnectionBoardClient,
    ConnectionBoardPortal,
    ConnectionBoardStep,
} from '../../model';

/** Клиент установил приложение сам, и портал ещё не приняли в работу. */
export const isNewInstall = (
    portal: Pick<ConnectionBoardPortal, 'origin' | 'approval'>,
): boolean =>
    portal.origin === 'self_installed' && portal.approval === 'pending';

/** Все шаги портала готовы. */
export const isPortalDone = (
    portal: Pick<ConnectionBoardPortal, 'doneCount' | 'totalCount'>,
): boolean => portal.totalCount > 0 && portal.doneCount >= portal.totalCount;

export interface BoardView {
    /** «Новые установки без клиента» — верхний блок, в таблице не повторяются. */
    newInstalls: ConnectionBoardPortal[];
    /** Порталы таблицы: сначала те, где есть что делать, готовые — внизу. */
    portals: ConnectionBoardPortal[];
    clients: ConnectionBoardClient[];
    /** Нет ни порталов, ни клиентов. */
    isEmpty: boolean;
}

/** Раскладывает доску по блокам; внутри блока порядок сервера сохраняется. */
export const boardView = (board: ConnectionBoard): BoardView => {
    const newInstalls = board.portals.filter(isNewInstall);
    const rest = board.portals.filter(portal => !isNewInstall(portal));
    return {
        newInstalls,
        portals: [
            ...rest.filter(portal => !isPortalDone(portal)),
            ...rest.filter(isPortalDone),
        ],
        clients: board.clientsWithoutPortal,
        isEmpty:
            board.portals.length === 0 &&
            board.clientsWithoutPortal.length === 0,
    };
};

/** Порталы, у которых есть следующий шаг, — для блока на главной. */
export const unfinishedPortals = (
    portals: readonly ConnectionBoardPortal[],
    limit: number,
): ConnectionBoardPortal[] =>
    portals.filter(portal => portal.nextStep !== null).slice(0, limit);

/** Домен портала; его ещё нет — номер. */
export const portalTitle = (
    portal: Pick<ConnectionBoardPortal, 'portalId' | 'domain'>,
): string => portal.domain ?? TEXT.portalFallback(portal.portalId);

export interface PortalBadge {
    label: string;
    tone: Tone;
}

/** Значок у домена: портал отключён или ждёт одобрения. */
export const portalBadge = (
    portal: Pick<ConnectionBoardPortal, 'approval'>,
): PortalBadge | null => {
    if (portal.approval === 'blocked') {
        return { label: TEXT.blocked, tone: 'destructive' };
    }
    if (portal.approval === 'pending') {
        return { label: TEXT.pending, tone: 'warning' };
    }
    return null;
};

export interface StepMark {
    code: string;
    tone: Tone;
    /** Подсказка по наведению: «Вебхук портала: готово». */
    hint: string;
}

/** Отметки шагов в строке портала — по порядку, с подсказкой. */
export const stepMarks = (steps: readonly ConnectionBoardStep[]): StepMark[] =>
    steps.map(({ code, status, waiting }, index) => {
        const { label, tone } = stepStatusView(status, waiting);
        const title = isConnectionStepCode(code)
            ? CONNECTION_STEP_TEXT[code].title
            : TEXT.stepFallback(index + 1);
        return {
            code,
            // Приглушённая заливка сливается с карточкой: точки не видно.
            tone: tone === 'muted' ? 'neutral' : tone,
            hint: `${title}: ${label.toLowerCase()}`,
        };
    });
