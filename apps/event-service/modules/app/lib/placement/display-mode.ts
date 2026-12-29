import { APP_DISPLAY_MODE } from '../../types/app/app-type';

/** Порядок важен: совпадение ниже по списку перекрывает совпадение выше. */
const MODE_BY_PLACE: ReadonlyArray<[string, APP_DISPLAY_MODE]> = [
    ['DETAIL', APP_DISPLAY_MODE.ENTITY_CARD],
    ['TASK', APP_DISPLAY_MODE.TASK],
    ['ACTIVITY', APP_DISPLAY_MODE.TIMELINE],
    ['CALL_CARD', APP_DISPLAY_MODE.CALL_CARD],
];

export const getDisplayMode = (placement: string): APP_DISPLAY_MODE =>
    MODE_BY_PLACE.reduce<APP_DISPLAY_MODE>(
        (mode, [place, placeMode]) =>
            placement.includes(place) ? placeMode : mode,
        APP_DISPLAY_MODE.PUBLIC,
    );
