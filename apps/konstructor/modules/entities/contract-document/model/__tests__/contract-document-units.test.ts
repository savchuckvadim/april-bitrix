import { describe, expect, it } from 'vitest';
import { contractDocumentActions, contractDocumentReducer, type ContractDocumentState } from '../ContractDocumentSlice';
import type { ContractSpecificationItem } from '../dto';

/** Редьюсеры договорных единиц: у каждой своя форма, спецификация, номер и результат. */

const initial = contractDocumentReducer(undefined, { type: '@@init' });
const run = (
    state: ContractDocumentState,
    ...actions: Parameters<typeof contractDocumentReducer>[1][]
): ContractDocumentState => actions.reduce(contractDocumentReducer, state);

const specItem = (code: string, value: string): ContractSpecificationItem => ({
    type: 'string',
    name: code,
    isRequired: false,
    includes: [],
    group: 'specification',
    isActive: true,
    isDisable: false,
    order: 0,
    value,
    code,
});

const loadUnit = (key: string, value = 'исходное') =>
    contractDocumentActions.unitFormLoaded({ key, contractForm: [], specification: [specItem('s1', value)] });

describe('договорные единицы: форма спецификации', () => {
    it('единиц в начальном состоянии нет', () => {
        expect(initial.units).toEqual({});
    });

    it('загрузка: единица заводится, статус loading, затем ready со спецификацией', () => {
        const loading = run(initial, contractDocumentActions.unitFormLoading({ key: '201' }));
        expect(loading.units['201']).toMatchObject({ formStatus: 'loading', formError: null, specification: [] });
        const ready = run(loading, loadUnit('201'));
        expect(ready.units['201']?.formStatus).toBe('ready');
        expect(ready.units['201']?.specification.map(item => item.value)).toEqual(['исходное']);
    });

    it('сбой загрузки: статус error и текст у этой единицы, остальные не затронуты', () => {
        const state = run(
            initial,
            loadUnit('202'),
            contractDocumentActions.unitFormFailed({ key: '201', error: 'форма не загружена' }),
        );
        expect(state.units['201']).toMatchObject({ formStatus: 'error', formError: 'форма не загружена' });
        expect(state.units['202']?.formStatus).toBe('ready');
    });

    it('новая загрузка снимает прежнюю ошибку', () => {
        const state = run(
            initial,
            contractDocumentActions.unitFormFailed({ key: '201', error: 'сбой' }),
            contractDocumentActions.unitFormLoading({ key: '201' }),
        );
        expect(state.units['201']).toMatchObject({ formStatus: 'loading', formError: null });
    });

    it('сбой по той же сборке: загруженные раньше строки и правки остаются', () => {
        const state = run(
            initial,
            loadUnit('201'),
            contractDocumentActions.unitSpecificationValue({ key: '201', code: 's1', value: 'правка' }),
            contractDocumentActions.unitFormLoading({ key: '201' }),
            contractDocumentActions.unitFormFailed({ key: '201', error: 'сбой' }),
        );
        expect(state.units['201']?.specification[0]?.value).toBe('правка');
    });

    it('единицы живут отдельно от живой формы договора', () => {
        const state = run(initial, loadUnit('201'));
        expect(state.formStatus).toBe('idle');
        expect(state.specification).toEqual([]);
    });
});

describe('договорные единицы: правки менеджера', () => {
    it('значение спецификации правится только у своей единицы', () => {
        const state = run(
            initial,
            loadUnit('201'),
            loadUnit('202'),
            contractDocumentActions.unitSpecificationValue({ key: '201', code: 's1', value: 'правка' }),
        );
        expect(state.units['201']?.specification[0]?.value).toBe('правка');
        expect(state.units['202']?.specification[0]?.value).toBe('исходное');
    });

    it('правка значения в единице без состояния ничего не заводит', () => {
        const state = run(initial, contractDocumentActions.unitSpecificationValue({ key: '999', code: 's1', value: 'х' }));
        expect(state.units).toEqual({});
    });

    it('номер договора у каждой единицы свой и не трогает номер живого договора', () => {
        const state = run(
            initial,
            contractDocumentActions.setContractNumber('живой'),
            contractDocumentActions.unitContractNumber({ key: '201', value: '1/А' }),
            contractDocumentActions.unitContractNumber({ key: '202', value: '2/Б' }),
        );
        expect(state.units['201']?.contractNumber).toBe('1/А');
        expect(state.units['202']?.contractNumber).toBe('2/Б');
        expect(state.contractNumber).toBe('живой');
    });
});

describe('договорные единицы: формирование', () => {
    const done = { key: '201', link: 'https://disk/doc', documentName: 'Договор 1', savedToDisk: true };

    it('начало, успех: статус, ссылка и имя файла у единицы', () => {
        const started = run(initial, contractDocumentActions.unitGenerateStarted({ key: '201' }));
        expect(started.units['201']?.generate.status).toBe('generating');
        const finished = run(started, contractDocumentActions.unitGenerateDone(done));
        expect(finished.units['201']?.generate).toMatchObject({
            status: 'done',
            link: 'https://disk/doc',
            documentName: 'Договор 1',
            savedToDisk: true,
            error: null,
        });
    });

    it('сбой одной единицы не задевает результат другой', () => {
        const state = run(
            initial,
            contractDocumentActions.unitGenerateDone(done),
            contractDocumentActions.unitGenerateFailed({ key: '202', error: 'шаблон не найден' }),
        );
        expect(state.units['201']?.generate.status).toBe('done');
        expect(state.units['202']?.generate).toMatchObject({ status: 'error', error: 'шаблон не найден', link: null });
    });

    it('повторное формирование сбрасывает прежний результат', () => {
        const state = run(
            initial,
            contractDocumentActions.unitGenerateDone(done),
            contractDocumentActions.unitGenerateStarted({ key: '201' }),
        );
        expect(state.units['201']?.generate).toMatchObject({ status: 'generating', link: null, documentName: null });
    });

    it('результат живого договора не меняется', () => {
        const state = run(initial, contractDocumentActions.unitGenerateDone(done));
        expect(state.generate.status).toBe('idle');
    });
});

describe('договорные единицы: устаревание, чистка и сброс', () => {
    /** Живая форма и форма единицы загружены, у второй единицы сбой, форма третьей в пути. */
    const requested = () =>
        run(
            initial,
            contractDocumentActions.formLoaded({ contractForm: [], specification: [specItem('live', 'v')] }),
            loadUnit('201'),
            contractDocumentActions.unitFormFailed({ key: '202', error: 'сбой' }),
            contractDocumentActions.unitFormLoading({ key: '203' }),
        );

    it('formStale: все формы нужно запросить заново, редакция сборки новая', () => {
        const state = run(requested(), contractDocumentActions.formStale());
        expect(state.formStatus).toBe('idle');
        expect(Object.values(state.units).map(unit => unit.formStatus)).toEqual(['idle', 'idle', 'idle']);
        expect(state.formRevision).toBe(1);
        // строки остаются до новой загрузки: их читает отчёт о поставке
        expect(state.specification).toHaveLength(1);
        expect(state.units['201']?.specification).toHaveLength(1);
    });

    it('formStale до первого запроса и повторный: состояние не меняется', () => {
        expect(run(initial, contractDocumentActions.formStale())).toBe(initial);
        const stale = run(requested(), contractDocumentActions.formStale());
        expect(run(stale, contractDocumentActions.formStale())).toBe(stale);
    });

    it('загрузка после смены сборки убирает прежние строки: сбой не оставит их в договоре', () => {
        const state = run(
            requested(),
            contractDocumentActions.formStale(),
            contractDocumentActions.formLoading(),
            contractDocumentActions.formFailed('сбой'),
            contractDocumentActions.unitFormLoading({ key: '201' }),
            contractDocumentActions.unitFormFailed({ key: '201', error: 'сбой' }),
        );
        expect(state.specification).toEqual([]);
        expect(state.units['201']?.specification).toEqual([]);
    });

    it('unitsRetained оставляет только единицы среди участников', () => {
        const state = run(
            initial,
            loadUnit('201'),
            loadUnit('202'),
            contractDocumentActions.unitContractNumber({ key: '203', value: '3' }),
            contractDocumentActions.unitsRetained(['202']),
        );
        expect(Object.keys(state.units)).toEqual(['202']);
        expect(state.units['202']?.formStatus).toBe('ready');
    });

    it('unitsRetained с пустым списком чистит все единицы', () => {
        const state = run(initial, loadUnit('201'), contractDocumentActions.unitsRetained([]));
        expect(state.units).toEqual({});
    });

    it('reset чистит всё: живой договор и единицы', () => {
        const state = run(
            initial,
            contractDocumentActions.setContractNumber('живой'),
            loadUnit('201'),
            contractDocumentActions.unitContractNumber({ key: '201', value: '1' }),
            contractDocumentActions.reset(),
        );
        // редакция новая: ответ на запрос прежней сделки в новую не попадёт
        expect(state).toEqual({ ...initial, formRevision: 1 });
    });
});

describe('смена режима вариантов: результаты формирования устарели', () => {
    it('готовый и сбойный результат живого договора и единиц сбрасываются, спецификации остаются', () => {
        const state = run(
            initial,
            contractDocumentActions.generateDone({ link: 'https://doc', documentName: 'Договор', savedToDisk: true }),
            loadUnit('201'),
            contractDocumentActions.unitGenerateDone({
                key: '201',
                link: 'https://unit',
                documentName: 'Договор 201',
                savedToDisk: true,
            }),
            contractDocumentActions.unitGenerateFailed({ key: '202', error: 'нет договора' }),
            contractDocumentActions.generateStale(),
        );
        expect(state.generate.status).toBe('idle');
        expect(state.generate.link).toBeNull();
        expect(state.units['201']?.generate.status).toBe('idle');
        expect(state.units['201']?.generate.link).toBeNull();
        expect(state.units['202']?.generate.status).toBe('idle');
        expect(state.units['201']?.formStatus).toBe('ready');
        expect(state.units['201']?.specification.map(item => item.value)).toEqual(['исходное']);
    });

    it('идущее формирование не трогается', () => {
        const state = run(
            initial,
            contractDocumentActions.generateStarted(),
            contractDocumentActions.unitGenerateStarted({ key: '201' }),
            contractDocumentActions.generateStale(),
        );
        expect(state.generate.status).toBe('generating');
        expect(state.units['201']?.generate.status).toBe('generating');
    });

    it('номера договоров и поля сделки остаются: менеджер их уже вписал', () => {
        const state = run(
            initial,
            contractDocumentActions.setContractNumber('Д-1'),
            contractDocumentActions.unitContractNumber({ key: '201', value: 'Д-2' }),
            contractDocumentActions.generateStale(),
        );
        expect(state.contractNumber).toBe('Д-1');
        expect(state.units['201']?.contractNumber).toBe('Д-2');
    });
});
