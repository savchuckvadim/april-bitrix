import { CONNECTION_BOARD_KEY } from '@/modules/entities/portal/connection/consts/query-keys.const';
import type { DeleteTarget } from '@/modules/shared/ui/delete-check';
import { ClientHelper } from './api/client-helper';

const helper = new ClientHelper();

/** Удаление клиента: название вводят для подтверждения. */
export const clientDeleteTarget = (clientId: number): DeleteTarget => ({
    checkKey: ['client-deletion', clientId],
    load: () => helper.getDeletionCheck(clientId),
    remove: (name) => helper.deleteClient(clientId, name),
    texts: {
        action: 'Удалить клиента',
        description: 'Удалить можно клиента без порталов и без людей с доступом: сервер сначала проверит, что к нему привязано.',
        dialogTitle: (title) => `Удалить клиента ${title}`.trim(),
        removableTitle: 'Исчезнет вместе с клиентом',
        confirmLabel: (title) => `Введите название: ${title}`,
        done: (title) => `Клиент ${title} удалён`,
    },
    listPath: '/client',
    staleKeys: [['clients'], ['portals'], CONNECTION_BOARD_KEY],
    removedKeys: [
        ['client', clientId],
        ['client-overview', clientId],
    ],
});
