'use client';

import { Maximize2 } from 'lucide-react';
import { IconAction, type IconActionSize } from '@workspace/april-ui/actions';

export interface FrameExpandActionProps {
    /** Кнопка есть только во вкладке карточки (useAppShell().frameExpand.isAvailable) */
    isAvailable: boolean;
    /** Выравнивание уже идёт */
    isBusy: boolean;
    onExpand: () => void;
    size?: IconActionSize;
    align?: 'start' | 'center' | 'end';
}

/**
 * «Развернуть на весь экран»: карточка Битрикса прокручивается к шапке
 * приложения, фрейм встаёт по высоте окна. Одна кнопка для обеих шапок вкладки
 * карточки — обычной и полосы экрана внимания. Пока выравнивание идёт, кнопка
 * занята (`busy`): фокус клавиатуры остаётся на ней, повторные нажатия не
 * проходят (сессия их тоже пропускает).
 */
export const FrameExpandAction = ({
    isAvailable,
    isBusy,
    onExpand,
    size = 'sm',
    align,
}: FrameExpandActionProps) =>
    isAvailable ? (
        <IconAction
            icon={Maximize2}
            label="Развернуть на весь экран"
            hint="Прокрутить карточку к шапке приложения и подогнать высоту под окно"
            busy={isBusy}
            onClick={onExpand}
            size={size}
            side="bottom"
            align={align}
        />
    ) : null;
