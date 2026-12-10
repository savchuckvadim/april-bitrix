import { describe, expect, it } from 'vitest';
import { CheckPresentationFieldType } from '../type/check-presentation-type';
import {
    afterPresentationActions,
    afterPresentationReducer,
    type AfterPresentationState,
} from './AfterPresentationSlice';

/**
 * Сценарий двух писателей: отчёт записал ответ, менеджер поверх правит то
 * же поле вручную (XvostFields). Без syncAnswer повторная запись отчёта
 * персистила бы committed со СТАРЫМ значением и откатывала ручную правку.
 */
const run = (
    state: AfterPresentationState | undefined,
    action: Parameters<typeof afterPresentationReducer>[1],
) => afterPresentationReducer(state, action);

describe('afterPresentation.setAnswer гасит подтверждение', () => {
    it('правка ответа снимает isConfirmed', () => {
        let state = run(
            undefined,
            afterPresentationActions.setConfirmed({ status: true }),
        );
        expect(state.isConfirmed).toBe(true);

        state = run(
            state,
            afterPresentationActions.setAnswer({
                id: 'op_xvost_offered',
                value: 'поправил',
            }),
        );
        // Отчёт уйдёт ровно с тем, что на экране: при отправке ответы снова
        // зафиксируются и запишутся в карточку.
        expect(state.isConfirmed).toBe(false);
    });

    it('синхронизация ручной правки подтверждение НЕ гасит', () => {
        let state = run(
            undefined,
            afterPresentationActions.setConfirmed({ status: true }),
        );
        state = run(
            state,
            afterPresentationActions.syncAnswer({
                id: 'op_xvost_decision_call_date',
                value: '2026-12-10',
            }),
        );
        // syncAnswer пишет и в answers, и в committed — снимок остаётся честным.
        expect(state.isConfirmed).toBe(true);
    });
});

describe('afterPresentation.syncAnswer', () => {
    it('пишет ручную правку и в answers, и в committed', () => {
        let state = run(
            undefined,
            afterPresentationActions.setAnswer({
                id: 'op_xvost_decision_call_date',
                value: '2026-12-01',
            }),
        );
        state = run(state, afterPresentationActions.commitAnswers());

        state = run(
            state,
            afterPresentationActions.syncAnswer({
                id: 'op_xvost_decision_call_date',
                value: '2026-12-10',
            }),
        );

        // Повторная запись (commit + персист committed) уже не откатит.
        state = run(state, afterPresentationActions.commitAnswers());
        expect(
            state.checkPresentation.answers.op_xvost_decision_call_date,
        ).toBe('2026-12-10');
        expect(
            state.checkPresentation.committed.op_xvost_decision_call_date,
        ).toBe('2026-12-10');
    });
});

/**
 * Текстовый пункт — ОДНО поле (03.12.2026): в `answers` лежит ровно
 * набранное, без сборки из подвопросов. Ответ, сохранённый прежней формой
 * в любом виде, остаётся значением поля как есть.
 */
describe('afterPresentation: пункт — одно поле', () => {
    const ITEM = {
        id: 'op_5k_competitor',
        type: CheckPresentationFieldType.STRING,
        code: 'op_5k_competitor',
        title: 'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ',
        placeholder: '',
        required: false,
        questions: ['С какой системой работает сейчас', 'Сколько платят'],
    };

    const init = () =>
        run(
            undefined,
            afterPresentationActions.setInitialized({ items: [ITEM] }),
        );

    it('инициализация не сеет шаблон в ответы', () => {
        const state = init();

        expect(state.checkPresentation.answers).toEqual({});
        expect(state.initialized).toBe(true);
    });

    it('набранный текст — значение поля как есть, пробел в конце не съеден', () => {
        const state = run(
            init(),
            afterPresentationActions.setAnswer({
                id: ITEM.id,
                value: 'Консультант, ',
            }),
        );

        expect(state.checkPresentation.answers[ITEM.id]).toBe('Консультант, ');
        expect(state.isConfirmed).toBe(false);
    });

    it('ответ прежней формы с подвопросами не теряется и правится как текст', () => {
        const old = 'Консультант\n2. Сколько платят — 12 000 в месяц';
        let state = run(
            init(),
            afterPresentationActions.syncAnswer({ id: ITEM.id, value: old }),
        );
        expect(state.checkPresentation.answers[ITEM.id]).toBe(old);

        state = run(
            state,
            afterPresentationActions.setAnswer({
                id: ITEM.id,
                value: `${old}\nдоговор до марта`,
            }),
        );
        expect(state.checkPresentation.answers[ITEM.id]).toBe(
            `${old}\nдоговор до марта`,
        );
    });
});

describe('afterPresentation: «Желание»', () => {
    const ID = 'op_xvost_desire';

    it('выбор и причина собираются в одно значение поля', () => {
        let state = run(
            undefined,
            afterPresentationActions.setDesireChoice({
                id: ID,
                choice: 'want',
            }),
        );
        expect(state.checkPresentation.answers[ID]).toBe('Хочу');

        state = run(
            state,
            afterPresentationActions.setDesireReason({
                id: ID,
                reason: 'судебная практика ',
            }),
        );
        expect(state.checkPresentation.answers[ID]).toBe(
            'Хочу — что понравилось: судебная практика',
        );
        // Причина в черновике — как набрана: пробел в конце не съеден.
        expect(state.checkPresentation.desire[ID]?.reason).toBe(
            'судебная практика ',
        );
    });

    it('смена выбора сохраняет набранную причину', () => {
        let state = run(
            undefined,
            afterPresentationActions.setDesireReason({
                id: ID,
                reason: 'цены',
            }),
        );
        state = run(
            state,
            afterPresentationActions.setDesireChoice({
                id: ID,
                choice: 'not_want',
            }),
        );

        expect(state.checkPresentation.answers[ID]).toBe(
            'Не хочу — чего не хватило: цены',
        );
    });

    it('ответ, пришедший мимо формы, разбирается при первой правке', () => {
        // Старый текст «Хвоста» без выбора: выбор менеджер делает сам, его
        // слова остаются причиной.
        let state = run(
            undefined,
            afterPresentationActions.syncAnswer({
                id: ID,
                value: 'Понравился поиск',
            }),
        );
        state = run(
            state,
            afterPresentationActions.setDesireChoice({
                id: ID,
                choice: 'want',
            }),
        );

        expect(state.checkPresentation.answers[ID]).toBe(
            'Хочу — что понравилось: Понравился поиск',
        );
    });

    it('«Не выяснил» — выбор: значение поля и причина «почему»', () => {
        let state = run(
            undefined,
            afterPresentationActions.setDesireChoice({
                id: ID,
                choice: 'unknown',
            }),
        );
        expect(state.checkPresentation.answers[ID]).toBe('Не выяснил');

        state = run(
            state,
            afterPresentationActions.setDesireReason({
                id: ID,
                reason: 'клиент торопился',
            }),
        );
        expect(state.checkPresentation.answers[ID]).toBe(
            'Не выяснил — почему: клиент торопился',
        );
    });

    it('правка «Желания» снимает подтверждение', () => {
        let state = run(
            undefined,
            afterPresentationActions.setConfirmed({ status: true }),
        );
        state = run(
            state,
            afterPresentationActions.setDesireChoice({
                id: ID,
                choice: 'want',
            }),
        );

        expect(state.isConfirmed).toBe(false);
    });
});

describe('afterPresentation: сброс перед новым событием', () => {
    it('ответы, черновики и флаги отправки гаснут, состав формы остаётся', () => {
        let state = run(
            undefined,
            afterPresentationActions.setInitialized({ items: [] }),
        );
        state = run(
            state,
            afterPresentationActions.setDesireChoice({
                id: 'op_xvost_desire',
                choice: 'want',
            }),
        );
        state = run(
            state,
            afterPresentationActions.setShowMissing({ status: true }),
        );
        state = run(
            state,
            afterPresentationActions.setSaving({ status: true }),
        );

        state = run(state, afterPresentationActions.resetForNewEvent());

        expect(state.checkPresentation.answers).toEqual({});
        expect(state.checkPresentation.desire).toEqual({});
        expect(state.showMissing).toBe(false);
        expect(state.isSaving).toBe(false);
        expect(state.initialized).toBe(true);
    });
});

/*
 * Ответы одного клиента не переезжают к другому: отправка по клиенту А
 * встала на окне связи с заявкой, менеджер ушёл к списку и открыл
 * презентацию клиента Б — форма Б обязана быть чистой.
 */
describe('afterPresentation: ответы привязаны к событию', () => {
    const filled = (key: string) => {
        let state = run(
            undefined,
            afterPresentationActions.bindToEvent({ key }),
        );
        state = run(
            state,
            afterPresentationActions.setAnswer({
                id: 'op_xvost_offered',
                value: 'Проф',
            }),
        );
        state = run(state, afterPresentationActions.commitAnswers());
        state = run(
            state,
            afterPresentationActions.setConfirmed({ status: true }),
        );
        return run(
            state,
            afterPresentationActions.setWriteRefused({ status: true }),
        );
    };

    it('другое событие — ответы, снимок и флаги отправки гаснут', () => {
        const state = run(
            filled('42:5::'),
            afterPresentationActions.bindToEvent({ key: '77:9::' }),
        );

        expect(state.checkPresentation.answers).toEqual({});
        expect(state.checkPresentation.committed).toEqual({});
        expect(state.isConfirmed).toBe(false);
        expect(state.writeRefused).toBe(false);
        expect(state.eventKey).toBe('77:9::');
    });

    it('то же событие (вернулся к делу) — ответы на месте', () => {
        const state = run(
            filled('42:5::'),
            afterPresentationActions.bindToEvent({ key: '42:5::' }),
        );

        expect(state.checkPresentation.answers).toEqual({
            op_xvost_offered: 'Проф',
        });
        expect(state.isConfirmed).toBe(true);
    });
});

describe('afterPresentation: два «новых» события подряд у одного клиента', () => {
    it('после отправки первого форма второго — чистая, хоть ключ и тот же', () => {
        const KEY = 'new:5::';
        let state = run(
            undefined,
            afterPresentationActions.bindToEvent({ key: KEY }),
        );
        state = run(
            state,
            afterPresentationActions.setAnswer({
                id: 'op_xvost_offered',
                value: 'Проф',
            }),
        );
        // Отчёт ушёл (sendEvent: accepted / в очереди) — помечен отправленным.
        state = run(
            state,
            afterPresentationActions.markSent({ operationId: 'op-1' }),
        );
        // Пометка экран не трогает: отправленное видно до ухода с формы.
        expect(state.checkPresentation.answers).toEqual({
            op_xvost_offered: 'Проф',
        });

        state = run(state, afterPresentationActions.bindToEvent({ key: KEY }));

        expect(state.checkPresentation.answers).toEqual({});
    });
});

describe('afterPresentation.commitAnswers с дописками отправки', () => {
    it('дописки — только в снимок, в форме остаётся набранное', () => {
        let state = run(
            undefined,
            afterPresentationActions.setAnswer({
                id: 'op_5k_competitor',
                value: '15 000',
            }),
        );
        state = run(
            state,
            afterPresentationActions.commitAnswers({
                overrides: {
                    op_5k_competitor: 'Кодекс · платят: 15 000',
                    op_pres_interlocutor_post: 'Главбух',
                },
            }),
        );

        expect(state.checkPresentation.answers.op_5k_competitor).toBe('15 000');
        expect(state.checkPresentation.committed).toEqual({
            op_5k_competitor: 'Кодекс · платят: 15 000',
            op_pres_interlocutor_post: 'Главбух',
        });
    });
});
