/**
 * Шаги, которые показываем, пока летит запрос отправки отчёта.
 *
 * ЧЕСТНО О ПРИРОДЕ ЭТИХ ШАГОВ: телеметрии с бэкенда нет — эндпоинт отдаёт
 * один ответ в конце. Шаги переключаются по времени и лишь ПРИБЛИЖАЮТ реальный
 * порядок работы `EventReportUseCase` (сущность → сделки → задачи → KPI).
 * Поэтому здесь нет процентов и нет обещания «осталось N секунд»: показываем
 * только то, чем сервер занят по смыслу. Финальный экран рисуется строго по
 * настоящему ответу, а не по таймеру.
 *
 * Когда на бэкенде появится очередь со статусом задачи — этот файл заменяется
 * маппингом реальных стадий, а UI не трогаем.
 */
export interface FlowProgressStep {
    /** С какой секунды показывать шаг. */
    fromMs: number;
    title: string;
    hint: string;
}

export const FLOW_PROGRESS_STEPS: FlowProgressStep[] = [
    {
        fromMs: 0,
        title: 'Сохраняем отчёт',
        hint: 'записываем комментарий и статус работы',
    },
    {
        fromMs: 2500,
        title: 'Обновляем сделки и задачи',
        hint: 'двигаем стадии и закрываем текущее событие',
    },
    {
        fromMs: 6000,
        title: 'Записываем в отчётность',
        hint: 'событие попадёт в KPI отдела',
    },
];

/** Сколько ждём, прежде чем сказать «дольше обычного». */
export const FLOW_SLOW_AFTER_MS = 15000;

/**
 * Заставки на время ожидания.
 *
 * Смысл не декоративный: очередь работает секунды, и всё это время экран
 * должен чем-то жить, иначе ожидание читается как зависание. Картинки
 * сменяют друг друга, поэтому долгое ожидание не выглядит одинаковым кадром.
 *
 * Для скринридера они пустые (`alt=""`): содержательной информации не несут,
 * состояние операции читается из заголовка шага.
 */
export interface FlowShowcaseImage {
    src: string;
}

export const FLOW_SHOWCASE_IMAGES: FlowShowcaseImage[] = [
    { src: '/process/verification-img.webp' },
    { src: '/process/coming-soon.svg' },
    { src: '/process/megamenu-img.webp' },
    { src: '/process/profile-img.webp' },
    { src: '/process/error-img.webp' },
];

/** Не мигаем с первой секунды: короткая отправка должна пройти без картинок. */
export const FLOW_SHOWCASE_START_MS = 1500;

/** Как часто меняется кадр. Кратно тику прогресса (1с) — смены равномерные. */
export const FLOW_SHOWCASE_INTERVAL_MS = 3000;

/**
 * Кадр на этот момент ожидания. `isReady` — загружена ли картинка: не
 * загруженную не показываем (иначе рамка рисуется пустой и картинка
 * проступает через секунды) — берём следующую готовую по кругу, а если
 * готовых нет — кадра нет, место под него просто пустое.
 */
export const getFlowShowcaseImage = (
    elapsedMs: number,
    isReady: (image: FlowShowcaseImage) => boolean = () => true,
): FlowShowcaseImage | null => {
    if (elapsedMs < FLOW_SHOWCASE_START_MS) return null;

    const total = FLOW_SHOWCASE_IMAGES.length;
    const start =
        Math.floor(
            (elapsedMs - FLOW_SHOWCASE_START_MS) / FLOW_SHOWCASE_INTERVAL_MS,
        ) % total;

    for (let shift = 0; shift < total; shift++) {
        const candidate = FLOW_SHOWCASE_IMAGES[(start + shift) % total];
        if (candidate && isReady(candidate)) return candidate;
    }
    return null;
};

export const getFlowProgressStep = (elapsedMs: number): FlowProgressStep => {
    let step = FLOW_PROGRESS_STEPS[0]!;
    for (const candidate of FLOW_PROGRESS_STEPS) {
        if (elapsedMs >= candidate.fromMs) step = candidate;
    }
    return step;
};

export const getIsFlowSlow = (elapsedMs: number): boolean =>
    elapsedMs >= FLOW_SLOW_AFTER_MS;
