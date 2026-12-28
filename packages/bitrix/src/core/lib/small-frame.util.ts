/**
 * «Маленький экран» — вкладка карточки CRM (`*_DETAIL_TAB`): фрейм на всю
 * ширину блока и высотой с окно браузера, скролл у приложения свой.
 *
 * Этот файл — правило по умолчанию. Высота здесь догадка: окно браузера минус
 * запас на его интерфейс (`BROWSER_UI_PX`). Страницу Битрикса правило не
 * подкручивает: родитель на `setScroll` делает `window.scrollTo` в документе
 * карточки по абсолютной позиции, верх фрейма в этом документе вслепую не
 * угадать. Легаси слал `scrollParentWindow(100)`, автоскролл до 12.11 уводил
 * карточку в самый низ — оба убраны. Менеджер докручивает карточку сам.
 *
 * Точное выравнивание лежит рядом и включается приложением явно (сейчас
 * только конструктор): `createSmallFrameSession().begin(api, { storageKey, align: true })`.
 * Оно меряет положение фрейма (`small-frame-measure.ts`: IntersectionObserver
 * отдаёт видимую часть фрейма и в чужом origin), один раз при входе
 * прокручивает карточку к шапке приложения и ставит высоту по видимой области;
 * `topGap` оставляет над приложением полоску карточки. Пара «верх фрейма,
 * интерфейс браузера» запоминается на портал и вид вкладки. Решения — чистые
 * функции в `small-frame-align.util.ts`, прогон — `small-frame-align.runner.ts`,
 * состояние и наблюдатель — `small-frame-session.ts`. Сбой выравнивания
 * возвращает высоту: по калибровке, пока замеры её не опровергли, иначе по
 * правилу этого файла.
 *
 * `watchSmallFrameHeight(api)` без третьего аргумента работает как раньше: так
 * его зовут «Звонки» и сервисное приложение.
 */

/**
 * Запас на интерфейс браузера над страницей: вкладки, адресная строка,
 * закладки (у типичного Chrome с панелью закладок ~121px). Лучше недобрать:
 * тогда под приложением видна полоска карточки, и его низ цел.
 */
export const BROWSER_UI_PX = 130;

/** Ниже не ужимаем: на совсем низком окне приложение листается целиком. */
export const SMALL_FRAME_MIN_HEIGHT = 560;

/**
 * Окно браузера ниже этого рабочим не бывает: у свёрнутого окна Chrome на
 * Windows `outerHeight` — несколько десятков пикселей.
 */
export const MIN_BROWSER_WINDOW_PX = 200;

/** Как часто сверять окно браузера: фрейм не получает resize, когда меняют окно. */
export const SMALL_FRAME_CHECK_MS = 1000;

export const isDetailTabPlacement = (code: string | null | undefined): boolean =>
    Boolean(code?.endsWith('_DETAIL_TAB'));

/**
 * Окно браузера свёрнуто: размер у него есть, но к экрану он не относится.
 * Ноль сюда не входит: там размера окна нет совсем, и высота идёт по экрану.
 */
export const isBrowserWindowMinimized = (outerHeight: number): boolean =>
    outerHeight > 0 && outerHeight < MIN_BROWSER_WINDOW_PX;

/**
 * Высота фрейма: окно браузера за вычетом его интерфейса. `outerHeight` во
 * фрейме отдаёт размер окна браузера, поэтому высота верна и у окна на
 * полэкрана. Нет его — экран за вычетом панели задач.
 */
export const smallFrameHeight = (outerHeight: number, availHeight: number): number => {
    const windowHeight = outerHeight > 0 ? outerHeight : availHeight;
    return Math.max(SMALL_FRAME_MIN_HEIGHT, Math.round(windowHeight - BROWSER_UI_PX));
};

/** Кто умеет выставить фрейму высоту (BitrixBaseApi.fitToHeight). */
export interface FrameHeightFitter {
    fitToHeight(height: number): Promise<boolean>;
}

/**
 * Какую высоту держать сейчас. null — высоту не трогать: фреймом занято
 * выравнивание (`small-frame-session.ts`).
 */
export type SmallFrameTarget = () => number | null;

const windowTarget: SmallFrameTarget = () =>
    smallFrameHeight(window.outerHeight, window.screen.availHeight);

/**
 * Держит высоту фрейма равной окну браузера: сразу, при resize/focus и раз в
 * секунду (смена окна браузера фрейму событий не шлёт). Повторно не дёргает
 * Битрикс, пока высота совпадает. Возвращает отписку.
 *
 * Свёрнутое окно высоту не меняет: фрейм стал бы низким, документ карточки
 * укоротился, и браузер сбросил бы её прокрутку. Менеджер развернул бы окно и
 * увидел карточку с самого верха.
 *
 * `resolveTarget` подменяет цель: сессия выравнивания отдаёт измеренную
 * высоту видимой области. Без него цель — правило `smallFrameHeight`.
 */
export const watchSmallFrameHeight = (
    fitter: FrameHeightFitter,
    checkMs: number = SMALL_FRAME_CHECK_MS,
    resolveTarget: SmallFrameTarget = windowTarget,
): (() => void) => {
    let applied = 0;
    let busy = false;

    const sync = async () => {
        if (busy || isBrowserWindowMinimized(window.outerHeight)) return;
        const target = resolveTarget();
        if (target === null) return;
        if (target === applied && Math.abs(window.innerHeight - target) <= 1) return;
        busy = true;
        const ok = await fitter.fitToHeight(target);
        busy = false;
        if (ok) applied = target;
    };

    const onChange = (): void => {
        void sync();
    };
    onChange();
    const timer = setInterval(onChange, checkMs);
    window.addEventListener('resize', onChange);
    window.addEventListener('focus', onChange);
    return () => {
        clearInterval(timer);
        window.removeEventListener('resize', onChange);
        window.removeEventListener('focus', onChange);
    };
};
