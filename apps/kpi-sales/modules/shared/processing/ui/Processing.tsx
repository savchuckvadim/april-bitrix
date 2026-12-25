'use client';

import {
    GradientCountdown,
    ProcessingHero,
    ProcessingScreen,
} from '@workspace/april-ui/feedback';
import { PROCESSING_TIMER_KEY } from '../lib/processing-fx';

/** Заставка внутри страницы, а не вместо неё. */
export interface ProcessingEmbedded {
    /** Сколько осталось счётчику, сек (свой отсчёт, без персиста). */
    countdownSec: number;
    /** Что написать вместо счётчика, когда он кончился. */
    finishedLabel: string;
}

/**
 * Экран сборки отчёта продаж. Вёрстка, таймер и палитра — из дизайн-системы
 * (@workspace/april-ui); локально остаётся только ключ персиста таймера —
 * он обязан отличаться от сервисного отчёта, иначе переход между отчётами
 * продолжит чужой отсчёт.
 *
 * embedded — та же заставка под шапкой отчёта (долгий расчёт): фон страницы
 * свой, а счётчик не обещает «почти готово», пока цифр нет.
 */
export const Processing = ({
    embedded,
}: {
    embedded?: ProcessingEmbedded;
}) => {
    if (!embedded) {
        return <ProcessingScreen persistKey={PROCESSING_TIMER_KEY} />;
    }
    return (
        <div className="flex flex-col items-center px-4 py-6 text-center">
            <ProcessingHero>
                <GradientCountdown
                    duration={embedded.countdownSec}
                    size={70}
                    finishedLabel={embedded.finishedLabel}
                />
            </ProcessingHero>
        </div>
    );
};
