'use client';

import { FC } from 'react';
import { HintTooltip } from '@workspace/april-ui';
import { TONE_SOFT } from '@workspace/april-ui/tones';
import { cn } from '@workspace/ui/lib/utils';
import { useThemeTraits } from '@workspace/theme';
import { usePresentationCount } from '../lib/hooks/use-presentation-count';

/**
 * Сколько презентаций уже провели клиенту — цифрой в шапке.
 *
 * Это первый вопрос при звонке давнему клиенту: показывали мы ему продукт или
 * нет. Раньше ответ был только внутри вкладки истории, до которой в разговоре
 * никто не доходит.
 *
 * Историю бейдж сам НЕ заказывает: цифра появляется, когда менеджер открыл
 * «Историю» (загрузка на каждом открытии фрейма стоила слишком дорого).
 *
 * Ноль не показываем: «Презентаций: 0» — шум, отсутствие и так очевидно по
 * пустой истории. Пока история не загружена, бейджа тоже нет — врать нулём
 * хуже, чем молчать.
 */
export const PresentationCountBadge: FC = () => {
    const count = usePresentationCount();
    // Тихая шапка (черта темы quietHeader): нейтральная подложка вместо
    // цвета типа — факт виден, пятна нет.
    const { quietHeader } = useThemeTraits();

    if (!count) return null;

    return (
        <HintTooltip
            title={`Презентаций проведено: ${count}`}
            lines={['Считаем по истории общения — по всем связям клиента.']}
        >
            <span
                className={cn(
                    'shrink-0 cursor-default rounded-full px-1.5 py-px text-[0.625rem] font-medium',
                    quietHeader
                        ? TONE_SOFT.muted
                        : 'bg-event-pres/20 text-[color:color-mix(in_oklab,var(--event-pres),var(--foreground)_var(--tone-soft-mix-strong))]',
                )}
            >
                през. {count}
            </span>
        </HintTooltip>
    );
};
