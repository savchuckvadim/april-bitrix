import {
    frameMeasureOf,
    type AlignCommand,
    type FrameMeasure,
} from '../small-frame-align.util';

/**
 * Модель карточки Битрикса для тестов выравнивания: документ карточки со
 * своим скроллом, в нём на высоте `offset` стоит наш фрейм. Прокрутка, как у
 * настоящего `window.scrollTo`, упирается в конец документа.
 */
export interface FakeCard {
    /** Верх фрейма в документе карточки (заголовок и вкладки Битрикса над ним). */
    offset: number;
    /** Высота видимой области. */
    viewport: number;
    /** Сколько карточки осталось под фреймом. */
    below: number;
    /** Высота фрейма. */
    frame: number;
    /** Прокрутка документа карточки. */
    scroll: number;
}

export const fakeCard = (card: Partial<FakeCard> = {}): FakeCard => ({
    offset: 178,
    viewport: 919,
    below: 40,
    frame: 600,
    scroll: 0,
    ...card,
});

const maxScroll = (card: FakeCard): number =>
    Math.max(0, card.offset + card.frame + card.below - card.viewport);

/** Команда выравнивания на модели: высота фрейма или прокрутка с упором в конец документа. */
export const applyCommand = (card: FakeCard, command: AlignCommand): void => {
    if (command.kind === 'resize') card.frame = command.height;
    else card.scroll = command.to;
    card.scroll = Math.min(Math.max(0, card.scroll), maxScroll(card));
};

/** Что отдал бы IntersectionObserver: цель на весь фрейм, обрезанная видимой областью. */
export const measureCard = (card: FakeCard): FrameMeasure | null => {
    const top = card.offset - card.scroll;
    const visibleFrom = Math.max(0, top);
    const visibleTo = Math.min(card.viewport, top + card.frame);
    return frameMeasureOf(
        { top: 0, height: card.frame },
        { top: Math.max(0, -top), height: Math.max(0, visibleTo - visibleFrom) },
    );
};
