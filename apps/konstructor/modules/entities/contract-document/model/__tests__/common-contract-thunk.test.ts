import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { NETWORK_ERROR_TEXT } from '@/modules/shared/lib/request-error.util';
import { COMPLECT_MODE } from '../../../complect-variant/model/dto';
import { recordOf, snapshotRowsOf } from '../../../offer-document/lib/__fixtures__/variant-records';
import { generalOf } from '../../lib/__fixtures__/contract-general';
import { withTemplateAnswer } from '../../lib/__fixtures__/contract-templates-state';
import {
    OPEN_VARIANT_ID,
    OTHER_VARIANT_ID,
    contractUnitsState,
    twoVariantRecords,
    withReadyForms,
} from '../../lib/__fixtures__/contract-units-state';
import {
    SPECIFICATION_LOADING_REASON,
    TEMPLATE_CHECKING_REASON,
    commonContractBlocker,
} from '../../lib/select-contract-blocker';
import { selectCommonTemplateError, selectContractLayout } from '../../lib/select-contract-layout';
import { contractDocumentActions, contractDocumentReducer } from '../ContractDocumentSlice';
import { generateCommonContract, generateContract } from '../ContractDocumentThunk';
import { checkContractTemplates } from '../ContractTemplateThunk';
import type { ContractGenerateRequest, ContractTemplateCapabilities, ContractTemplateScope } from '../dto';

/** Один договор экрана (общий и по открытой сборке) и проверка его шаблона. Сеть и сохранение слепка подменены. */

interface GenerateReply {
    link: string;
    documentName: string;
    savedToDisk: boolean;
}

const mocks = vi.hoisted(() => ({
    generate: vi.fn<(request: ContractGenerateRequest) => Promise<GenerateReply>>(),
    templateCapabilities: vi.fn<(scope: ContractTemplateScope) => Promise<ContractTemplateCapabilities>>(),
    saveSnapshot: vi.fn<() => AppThunk<Promise<boolean>>>(),
}));

vi.mock('../../lib/api/contract-document-helper', () => ({
    ContractDocumentHelper: class {
        generate = mocks.generate;
        templateCapabilities = mocks.templateCapabilities;
    },
}));
vi.mock('../../../snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('../../../snapshot')>()),
    saveSnapshot: mocks.saveSnapshot,
}));

const makeStore = (initial: RootState) =>
    configureStore({
        reducer: (state: RootState = initial, action: UnknownAction): RootState => ({
            ...state,
            contractDocument: contractDocumentReducer(state.contractDocument, action),
        }),
        middleware: getDefault => getDefault({ immutableCheck: false, serializableCheck: false }),
    });

/** Режим «одним договором», спецификации вариантов загружены. */
const commonState = (records = twoVariantRecords()) =>
    withReadyForms(contractUnitsState(COMPLECT_MODE.single_contract, records));

const answer = (patch: Partial<ContractTemplateCapabilities> = {}): ContractTemplateCapabilities => ({
    templateId: '5',
    supportsSpecifications: true,
    supportsGarants: true,
    supportsProductRows: true,
    ...patch,
});

/** Ошибка HTTP, как её отдаёт axios. */
const httpError = (status: number, message: string) =>
    Object.assign(new Error(`Request failed with status code ${status}`), {
        isAxiosError: true,
        response: { status, data: { message } },
    });

beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.generate.mockResolvedValue({ link: 'https://disk/общий', documentName: 'Договор 15', savedToDisk: true });
    mocks.templateCapabilities.mockResolvedValue(answer());
    mocks.saveSnapshot.mockImplementation(() => async () => true);
});

describe('общий договор на все варианты', () => {
    it('один запрос на всех после сохранения сборки, результат у кнопки экрана', async () => {
        const store = makeStore(commonState());
        store.dispatch(contractDocumentActions.setContractNumber('15'));

        expect(await store.dispatch(generateCommonContract())).toBe(true);

        expect(mocks.generate).toHaveBeenCalledTimes(1);
        const [request] = mocks.generate.mock.calls[0]!;
        expect(request.contractNumber).toBe('15');
        expect(request.variants?.map(variant => variant.variantSmartId)).toEqual([OPEN_VARIANT_ID, OTHER_VARIANT_ID]);
        expect(mocks.saveSnapshot.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.generate.mock.invocationCallOrder[0]!,
        );
        const { generate, units } = store.getState().contractDocument;
        expect(generate).toMatchObject({ status: 'done', link: 'https://disk/общий', documentName: 'Договор 15' });
        expect(Object.values(units).map(unit => unit.generate.status)).toEqual(['idle', 'idle']);
    });

    it('сборку сменили, новая спецификация не загрузилась: договор с прежними строками не уходит', async () => {
        const store = makeStore(commonState());
        const key = String(OPEN_VARIANT_ID);
        store.dispatch(contractDocumentActions.formStale());
        store.dispatch(contractDocumentActions.unitFormLoading({ key }));
        store.dispatch(contractDocumentActions.unitFormFailed({ key, error: 'бэк недоступен' }));

        expect(await store.dispatch(generateCommonContract())).toBe(false);

        expect(mocks.generate).not.toHaveBeenCalled();
        expect(mocks.saveSnapshot).not.toHaveBeenCalled();
        expect(store.getState().contractDocument.generate.error).toBe(
            'Спецификация варианта «Бухгалтеру» не загрузилась: нажмите «Повторить» в его карточке',
        );
    });

    it('бэк отказал: менеджер видит его причину', async () => {
        mocks.generate.mockRejectedValue(httpError(400, 'Шаблон договора рассчитан на один комплект'));
        const store = makeStore(commonState());

        expect(await store.dispatch(generateCommonContract())).toBe(false);

        expect(store.getState().contractDocument.generate).toMatchObject({
            status: 'error',
            error: 'Шаблон договора рассчитан на один комплект',
        });
    });

    it('условия вариантов разные: запроса нет, причина у кнопки', async () => {
        const store = makeStore(
            commonState([
                recordOf(1, OPEN_VARIANT_ID, 'ur'),
                recordOf(2, OTHER_VARIANT_ID, 'ur', snapshotRowsOf(generalOf('internet', 12))),
            ]),
        );

        expect(await store.dispatch(generateCommonContract())).toBe(false);

        expect(mocks.generate).not.toHaveBeenCalled();
        expect(mocks.saveSnapshot).not.toHaveBeenCalled();
        expect(store.getState().contractDocument.generate.error).toContain('У вариантов разные виды договора');
    });
});

describe('договор по открытой сборке', () => {
    const singleState = () => withReadyForms(contractUnitsState(COMPLECT_MODE.compare, twoVariantRecords()));

    it('уходит один комплект, списка вариантов в запросе нет', async () => {
        const store = makeStore(singleState());

        expect(await store.dispatch(generateContract())).toBe(true);

        expect(mocks.generate).toHaveBeenCalledTimes(1);
        expect(mocks.generate.mock.calls[0]![0].variants).toBeUndefined();
        expect(store.getState().contractDocument.generate.status).toBe('done');
    });

    it('сборка изменилась после нажатия: договор ждёт новую спецификацию', async () => {
        const store = makeStore(singleState());
        store.dispatch(contractDocumentActions.formStale());

        expect(await store.dispatch(generateContract())).toBe(false);

        expect(mocks.generate).not.toHaveBeenCalled();
        expect(mocks.saveSnapshot).not.toHaveBeenCalled();
        expect(store.getState().contractDocument.generate.error).toBe(SPECIFICATION_LOADING_REASON);
    });
});

describe('проверка шаблона договора', () => {
    afterEach(() => vi.useRealTimers());

    it('спрашивает шаблон общего договора и по ответу выбирает раскладку', async () => {
        mocks.templateCapabilities.mockResolvedValue(answer({ supportsSpecifications: false }));
        const store = makeStore(commonState());
        expect(selectContractLayout(store.getState())).toBe('common');

        await store.dispatch(checkContractTemplates());

        expect(mocks.templateCapabilities).toHaveBeenCalledTimes(1);
        expect(mocks.templateCapabilities).toHaveBeenCalledWith({
            domain: 'gsr.bitrix24.ru',
            providerId: 1,
            contractType: 'abon',
            clientType: 'org',
            supplyType: 'internet',
        });
        expect(selectContractLayout(store.getState())).toBe('separate');
    });

    it('пока ответа нет, прежний остаётся: экран не мигает', async () => {
        const store = makeStore(withTemplateAnswer(commonState(), { supportsSpecifications: false }));
        let layoutWhileAsking: string | null = null;
        mocks.templateCapabilities.mockImplementation(async () => {
            layoutWhileAsking = selectContractLayout(store.getState());
            return answer({ supportsSpecifications: true });
        });

        await store.dispatch(checkContractTemplates());

        expect(layoutWhileAsking).toBe('separate');
        expect(selectContractLayout(store.getState())).toBe('common');
    });

    it('сбой: причина бэка в состоянии, прежний ответ сбой не затирает', async () => {
        mocks.templateCapabilities.mockRejectedValue(httpError(404, 'Шаблон договора не найден'));
        const fresh = makeStore(commonState());
        await fresh.dispatch(checkContractTemplates());
        expect(Object.values(fresh.getState().contractDocument.templates)).toEqual([
            {
                status: 'error',
                supportsSpecifications: null,
                supportsGarants: null,
                error: 'Шаблон договора не найден',
            },
        ]);

        const known = makeStore(withTemplateAnswer(commonState(), { supportsSpecifications: true }));
        await known.dispatch(checkContractTemplates());
        expect(Object.values(known.getState().contractDocument.templates)).toEqual([
            { status: 'ready', supportsSpecifications: true, supportsGarants: false, error: null },
        ]);
    });

    it('нет связи: русский текст', async () => {
        mocks.templateCapabilities.mockRejectedValue(Object.assign(new Error('Network Error'), { isAxiosError: true }));
        const store = makeStore(commonState());

        await store.dispatch(checkContractTemplates());

        expect(Object.values(store.getState().contractDocument.templates)[0]?.error).toBe(NETWORK_ERROR_TEXT);
    });

    it('бэк молчит: через десять секунд кнопка больше не ждёт', async () => {
        vi.useFakeTimers();
        mocks.templateCapabilities.mockImplementation(() => new Promise(() => undefined));
        const store = makeStore(commonState());
        const checking = store.dispatch(checkContractTemplates());
        const blocker = () => commonContractBlocker(store.getState());

        await vi.advanceTimersByTimeAsync(9_000);
        expect(blocker()).toBe(TEMPLATE_CHECKING_REASON);
        await vi.advanceTimersByTimeAsync(1_000);
        await checking;

        expect(blocker()).toBeNull();
        expect(selectCommonTemplateError(store.getState())).toBe('Не удалось проверить шаблон договора');
    });

    it('договор с одним комплектом: запросов нет', async () => {
        const store = makeStore(contractUnitsState(COMPLECT_MODE.compare, twoVariantRecords()));

        await store.dispatch(checkContractTemplates());

        expect(mocks.templateCapabilities).not.toHaveBeenCalled();
        expect(store.getState().contractDocument.templates).toEqual({});
    });
});
