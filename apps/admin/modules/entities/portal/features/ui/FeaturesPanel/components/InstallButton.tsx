'use client';

import { AButton, HintTooltip } from '@workspace/april-ui';
import { FEATURE_CARD_TEXT as TEXT } from '../../../consts/features.const';

interface InstallButtonProps {
    /** Почему нажать пока нельзя — текст сервера. */
    note: string;
}

/**
 * «Установить всё» — пока заглушка, всегда неактивна. Выключенная кнопка не
 * ловит ни мышь, ни фокус, поэтому подсказка висит на обёртке.
 */
export const InstallButton = ({ note }: InstallButtonProps) => (
    <HintTooltip lines={[note]}>
        <div
            tabIndex={0}
            className="w-44 cursor-not-allowed rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
            <AButton
                title={TEXT.install}
                size="small"
                color="grey"
                isActive={false}
            />
        </div>
    </HintTooltip>
);
