/**
 * Прокрутить экран к элементу с этим id (якорь карточки). Нет элемента на
 * странице — ничего не делаем; при «уменьшить анимацию» в системе прокрутка мгновенная.
 */
export const scrollToAnchor = (id: string): void => {
    const element = document.getElementById(id);
    if (!element) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
};
