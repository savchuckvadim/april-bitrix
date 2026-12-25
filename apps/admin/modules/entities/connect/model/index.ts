import type { GuideLinkItem } from '@/modules/shared/ui/guide';

/** Шаги подключения клиента по порядку. */
export const CONNECT_STEP_CODES = [
    'client_portal',
    'owner',
    'webhook',
    'app_keys',
    'install',
    'employees',
    'widgets',
    'entities',
    'oauth',
] as const;
export type ConnectStepCode = (typeof CONNECT_STEP_CODES)[number];

/** Шаг памятки: что сделать и где это делается сейчас. */
export interface ConnectStep {
    code: ConnectStepCode;
    title: string;
    /** Что сделать. */
    text: string;
    /** Вкладка карточки портала, где шаг выполняется; у первого шага её нет. */
    portalTab?: string;
    links: readonly GuideLinkItem[];
}

/** Памятка под шагами: что легко перепутать или не заметить. */
export interface ConnectMemo {
    title: string;
    text: string;
    link?: GuideLinkItem;
}
