import { CONNECTION_BOARD_KEY } from '@/modules/entities/portal/connection/consts/query-keys.const';
import type { DeleteTarget } from '@/modules/shared/ui/delete-check';
import { PortalHelper } from '../api/portal-helper';

const helper = new PortalHelper();

/** Удаление портала: домен вводят для подтверждения. */
export const portalDeleteTarget = (portalId: number): DeleteTarget => ({
    checkKey: ['portal-deletion', portalId],
    load: () => helper.getDeletionCheck(portalId),
    remove: (domain) => helper.deletePortal(portalId, domain),
    texts: {
        action: 'Удалить портал',
        description: 'Удалить можно только пустой портал: сервер сначала проверит, что к нему привязано.',
        dialogTitle: (title) => `Удалить портал ${title}`.trim(),
        removableTitle: 'Исчезнет вместе с порталом',
        confirmLabel: (title) => `Введите домен: ${title}`,
        done: (title) => `Портал ${title} удалён`,
    },
    listPath: '/portal/list',
    staleKeys: [['portals'], ['clients'], ['client'], ['client-overview'], CONNECTION_BOARD_KEY],
    removedKeys: [['portal', portalId]],
});
