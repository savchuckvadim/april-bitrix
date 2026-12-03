import { describe, expect, it } from 'vitest';
import {
    combineReducers,
    configureStore,
    createListenerMiddleware,
    type Reducer,
    type UnknownAction,
} from '@reduxjs/toolkit';
import { PresentationProp } from '@/modules/entities/EventPresentation/model/PresSlice';
import { questionnaireCatalogReducer } from '@/modules/entities/Questionnaire/model/QuestionnaireCatalogSlice';
import { checkPresentationData } from '@/modules/features/AfterPresentation/data/check-presentation';
import {
    afterPresentationActions,
    afterPresentationReducer,
} from '@/modules/features/AfterPresentation/model/AfterPresentationSlice';
import { startPresentationReportElsewhereListener } from '@/modules/features/AfterPresentation/model/PresentationReportElsewhereListener';
import {
    EventItemResultType,
    eventItemActions,
} from '@/modules/widgets/EventItem/model/EventItemSlice';
import type { AppStartListening } from '../store';
import { startPresentationReportEventListener } from './presentation-report-event-listener';

/**
 * Листенеры отчёта о презентации на живом сторе (настоящие слайсы отчёта
 * и каталога анкет, остальное — заглушки с нужными полями).
 */

const PATCH = 'test/patch';

/** Заглушка слайса: значение меняется действием `test/patch` по имени. */
const stub =
    <T extends object>(name: string, initial: T): Reducer<T> =>
    (state = initial, action) =>
        action.type === PATCH &&
        (action as UnknownAction & { name?: string }).name === name
            ? { ...state, ...(action as unknown as { value: Partial<T> }).value }
            : state;

const patch = (name: string, value: object) => ({ type: PATCH, name, value });

const makeStore = () => {
    const listener = createListenerMiddleware();
    const startListening =
        listener.startListening as unknown as AppStartListening;
    startPresentationReportElsewhereListener(startListening);
    startPresentationReportEventListener(startListening);

    const reducer = combineReducers({
        afterPresentation: afterPresentationReducer,
        questionnaireCatalog: questionnaireCatalogReducer,
        app: stub('app', {
            config: { withCheckPresentation: true },
            bitrix: { company: { ID: '5' }, deal: null, lead: null },
        }),
        eventTask: stub('eventTask', {
            current: { id: 42 } as { id: number } | null,
        }),
        eventPresentation: stub('eventPresentation', {
            [PresentationProp.IS_PRESENTATION_DONE]: true,
            [PresentationProp.IS_UNPLANNED_PRESENTATION]: false,
        }),
        eventItemMenu: stub('eventItemMenu', {
            type: EventItemResultType.RESULT as EventItemResultType | null,
        }),
    });

    return configureStore({
        reducer,
        middleware: getDefault =>
            getDefault({ serializableCheck: false }).prepend(
                listener.middleware,
            ),
    });
};

const openEvent = () =>
    eventItemActions.setEventItemMenuStatus({
        status: true,
        menuType: EventItemResultType.RESULT,
    });

describe('отчёт о презентации × анкеты звонка (askedElsewhere)', () => {
    it('отчёт на экране — каталог анкет знает его поля, отвеченные — отдельно', () => {
        const store = makeStore();
        store.dispatch(
            afterPresentationActions.setInitialized({
                items: checkPresentationData,
            }),
        );
        store.dispatch(
            afterPresentationActions.setAnswer({
                id: 'op_sale_date_prognoz',
                value: '2026-12-25',
            }),
        );

        const elsewhere = store.getState().questionnaireCatalog.askedElsewhere;
        expect(elsewhere.asked).toContain('op_sale_date_prognoz');
        expect(elsewhere.answered).toEqual(['op_sale_date_prognoz']);
    });

    it('отметку презентации сняли — анкеты снова спрашивают всё', () => {
        const store = makeStore();
        store.dispatch(
            afterPresentationActions.setInitialized({
                items: checkPresentationData,
            }),
        );
        store.dispatch(
            patch('eventPresentation', {
                [PresentationProp.IS_PRESENTATION_DONE]: false,
            }),
        );

        expect(store.getState().questionnaireCatalog.askedElsewhere).toEqual({
            asked: [],
            answered: [],
        });
    });
});

describe('отчёт о презентации × смена события', () => {
    const fillReport = (store: ReturnType<typeof makeStore>) => {
        store.dispatch(openEvent());
        store.dispatch(
            afterPresentationActions.setAnswer({
                id: 'op_xvost_offered',
                value: 'Проф',
            }),
        );
    };

    it('открыли презентацию другого клиента — форма чистая', () => {
        const store = makeStore();
        fillReport(store);

        store.dispatch(patch('eventTask', { current: { id: 77 } }));
        store.dispatch(
            patch('app', {
                config: { withCheckPresentation: true },
                bitrix: { company: { ID: '9' }, deal: null, lead: null },
            }),
        );
        store.dispatch(openEvent());

        expect(
            store.getState().afterPresentation.checkPresentation.answers,
        ).toEqual({});
    });

    it('вернулись к тому же делу — ответы на месте', () => {
        const store = makeStore();
        fillReport(store);

        store.dispatch(openEvent());

        expect(
            store.getState().afterPresentation.checkPresentation.answers,
        ).toEqual({ op_xvost_offered: 'Проф' });
    });
});
