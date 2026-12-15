'use client';

import { AButton } from '@workspace/april-ui';
import { CONNECTION_TEXT as TEXT } from '../../../consts/connection.const';

interface ConnectionInstallHintProps {
    /** Раскрыть шаг с ключами и прокрутить к нему. */
    onOpenKeys: () => void;
}

/** Шаг «Установка»: делается в Битрикс24, статус — в блоке шага с ключами. */
export const ConnectionInstallHint = ({ onOpenKeys }: ConnectionInstallHintProps) => (
    <div className="flex flex-col gap-2">
        <p className="text-sm">{TEXT.installText}</p>
        <div className="w-56">
            <AButton title={TEXT.installOpenKeys} size="small" color="grey" clickHendler={onOpenKeys} />
        </div>
    </div>
);
