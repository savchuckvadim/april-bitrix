import {
    imagePreloader,
    scheduleIdle,
} from '@/modules/app/lib/utills/image-preload';
import { getStaticAssetUrl } from '@/modules/app/lib/utills/static-asset';
import { FLOW_SHOWCASE_IMAGES, FlowShowcaseImage } from './flow-progress';

/**
 * Картинки витрины отправки грузятся заранее — в простое после старта
 * приложения и ещё раз (без повторной загрузки) при открытой форме отчёта.
 * К нажатию «Отправить» они уже в памяти, и кадр появляется сразу.
 */

/** Один адрес и для `<img>`, и для предзагрузки — иначе кэш не совпадёт. */
export const getFlowShowcaseUrl = (image: FlowShowcaseImage): string =>
    getStaticAssetUrl(image.src);

export const preloadFlowShowcase = (): void =>
    imagePreloader.preloadAll(FLOW_SHOWCASE_IMAGES.map(getFlowShowcaseUrl));

export const isFlowShowcaseReady = (image: FlowShowcaseImage): boolean =>
    imagePreloader.isReady(getFlowShowcaseUrl(image));

/** Предзагрузка в простое браузера; возвращает отмену. */
export const scheduleFlowShowcasePreload = (): (() => void) =>
    scheduleIdle(preloadFlowShowcase);
