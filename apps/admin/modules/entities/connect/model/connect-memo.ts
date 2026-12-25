import type { GuideLinkItem } from '@/modules/shared/ui/guide';

/** Памятка под доской: что легко перепутать или не заметить. */
export interface ConnectMemo {
    title: string;
    text: string;
    link?: GuideLinkItem;
}
