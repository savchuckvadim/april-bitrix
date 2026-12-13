/**
 * Заблаговременная загрузка картинок, чтобы на экране они появлялись сразу,
 * а не через секунды после того, как место под них уже нарисовано.
 *
 * Картинка грузится через `new Image()` и декодируется (`decode()`), а сам
 * объект остаётся в памяти: пока на него есть ссылка, браузер держит
 * декодированный кадр, и `<img>` с тем же адресом рисуется без задержки.
 * Готовность нужна витрине: показывать только то, что уже загружено.
 */
export type ImageFactory = () => HTMLImageElement;

export class ImagePreloader {
    private readonly images = new Map<string, HTMLImageElement>();
    private readonly ready = new Set<string>();

    constructor(private readonly createImage: ImageFactory) {}

    /** Повторный вызов с тем же адресом ничего не делает. */
    preload(url: string): void {
        if (this.images.has(url)) return;

        const image = this.createImage();
        image.decoding = 'async';
        image.src = url;
        this.images.set(url, image);

        void image.decode().then(
            () => {
                this.ready.add(url);
            },
            // Сбой сети — забываем, чтобы следующий вызов попробовал снова.
            () => {
                this.images.delete(url);
            },
        );
    }

    preloadAll(urls: readonly string[]): void {
        urls.forEach(url => this.preload(url));
    }

    isReady(url: string): boolean {
        return this.ready.has(url);
    }
}

/** Общий кэш приложения: одна загрузка на адрес за всю сессию. */
export const imagePreloader = new ImagePreloader(() => new Image());

/** Если `requestIdleCallback` нет — пауза перед фоновой работой. */
export const IDLE_FALLBACK_DELAY_MS = 1500;

/** Самое позднее, когда фоновая работа начнётся, даже если простоя не было. */
export const IDLE_TIMEOUT_MS = 5000;

/**
 * Выполнить в простое браузера, не мешая отрисовке. Возвращает отмену —
 * удобно отдавать прямо из `useEffect`. На сервере ничего не делает.
 */
export const scheduleIdle = (task: () => void): (() => void) => {
    if (typeof window === 'undefined') return () => undefined;

    if (typeof window.requestIdleCallback === 'function') {
        const id = window.requestIdleCallback(() => task(), {
            timeout: IDLE_TIMEOUT_MS,
        });
        return () => window.cancelIdleCallback(id);
    }

    const id = window.setTimeout(task, IDLE_FALLBACK_DELAY_MS);
    return () => window.clearTimeout(id);
};
