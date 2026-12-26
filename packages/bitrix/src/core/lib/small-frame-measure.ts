/**
 * Замер положения фрейма через IntersectionObserver.
 *
 * Наблюдатель с корнем по умолчанию работает и в чужом (cross-origin) фрейме:
 * `intersectionRect` цели приходит в координатах нашего фрейма и уже обрезан
 * окном верхнего уровня и всеми фреймами по пути (`rootBounds` при этом null —
 * так и должно быть). Цель — невидимый блок на весь фрейм. IntersectionObserver
 * есть в Chrome 109, более новых API здесь нет.
 */
import { frameMeasureOf, type FrameMeasure } from './small-frame-align.util';

/**
 * Сколько ждём первую запись наблюдателя: у видимого фрейма она приходит со
 * следующим кадром, в фоновой вкладке не приходит вовсе.
 */
export const MEASURE_TIMEOUT_MS = 250;

const TARGET_STYLE =
    'position:fixed;top:0;left:0;width:100%;height:100%;visibility:hidden;pointer-events:none;z-index:-1';

export interface FrameMeasurer {
    /** Свежий замер: новый наблюдатель, первая запись, отключение. null — записи нет. */
    measure(): Promise<FrameMeasure | null>;
    /** Убрать цель из документа. */
    dispose(): void;
}

const NO_MEASURER: FrameMeasurer = {
    measure: async () => null,
    dispose: () => undefined,
};

/** Первая запись нового наблюдателя — положение цели на этот кадр. */
const measureOnce = (target: Element): Promise<FrameMeasure | null> =>
    new Promise(resolve => {
        const waiting: { timer?: ReturnType<typeof setTimeout> } = {};
        const observer = new IntersectionObserver((entries, self) => {
            // запись пришла: таймер ожидания больше не нужен
            clearTimeout(waiting.timer);
            self.disconnect();
            const entry = entries[entries.length - 1];
            resolve(entry ? frameMeasureOf(entry.boundingClientRect, entry.intersectionRect) : null);
        });
        observer.observe(target);
        // запись не пришла: отключаемся сами
        waiting.timer = setTimeout(() => {
            observer.disconnect();
            resolve(null);
        }, MEASURE_TIMEOUT_MS);
    });

/**
 * Замерщик на время одного выравнивания: ставит цель на весь фрейм и убирает
 * её в `dispose`. Нет наблюдателя или документа — замеров нет, выравнивание
 * откатится к прежнему правилу.
 */
export const createFrameMeasurer = (): FrameMeasurer => {
    if (
        typeof document === 'undefined' ||
        typeof IntersectionObserver === 'undefined' ||
        !document.body
    ) {
        return NO_MEASURER;
    }
    const target = document.createElement('div');
    target.setAttribute('aria-hidden', 'true');
    target.style.cssText = TARGET_STYLE;
    document.body.appendChild(target);
    return {
        measure: () => measureOnce(target),
        dispose: () => target.remove(),
    };
};
