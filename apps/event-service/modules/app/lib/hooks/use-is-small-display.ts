'use client';
import useWindowSize from './display';

/** Уже этой ширины форма складывается в одну колонку. */
const SMALL_DISPLAY_WIDTH = 577;

export const useIsSmallDisplay = (): boolean =>
    useWindowSize().width < SMALL_DISPLAY_WIDTH;
