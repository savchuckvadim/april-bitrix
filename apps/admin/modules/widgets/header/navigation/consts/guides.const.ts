import { GUIDE_PATH as AI_GUIDE_PATH } from '@/modules/entities/ai-analytics-guide/consts/ai-analytics-guide.const';
import { CABINET_GUIDE_LOCAL_APP_HREF } from '@/modules/entities/cabinet-guide/consts/cabinet-guide.const';
import type { GuideLinkItem } from '@/modules/shared/ui/guide';

export const GUIDES_MENU_TITLE = 'Путеводители';

/** Путеводители админки — меню в шапке, доступно с любой страницы. */
export const GUIDES_MENU_LINKS: readonly GuideLinkItem[] = [
    {
        title: 'Подключение и кабинет клиента',
        href: CABINET_GUIDE_LOCAL_APP_HREF,
    },
    { title: 'AI-аналитика', href: AI_GUIDE_PATH },
    { title: 'Поддержка', href: '/support' },
];
