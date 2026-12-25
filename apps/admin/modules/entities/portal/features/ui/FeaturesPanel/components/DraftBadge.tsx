'use client';

import { HintTooltip } from '@workspace/april-ui';
import { ToneBadge } from '@workspace/april-ui/badges';
import { FEATURE_CARD_TEXT as TEXT } from '../../../consts/features.const';

/** «Состав уточняется»: что это значит — в подсказке; кнопка — ради фокуса. */
export const DraftBadge = () => (
    <HintTooltip lines={[TEXT.draftHint]}>
        <button
            type="button"
            className="flex cursor-help rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
            <ToneBadge tone="info" variant="soft">
                {TEXT.draft}
            </ToneBadge>
        </button>
    </HintTooltip>
);
