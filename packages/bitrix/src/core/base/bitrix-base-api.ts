// import * as https from 'https';
import { observeBitrixCall } from './bitrix-call-observer';
import { BitrixServerMode } from './bitrix-server-mode';
// import * as http from 'http';
// import { TelegramService } from '../../../telegram/telegram.service';
// import { AxiosResponse } from 'axios';
import {
    IBitrixBatchResponseResult,
    IBitrixResponse,
} from '../interface/bitrix-api.intterface';
// IBitrixBatchResponse,
import { BXApiSchema, EBxNamespace, TBXRequest, TBXResponse } from '../domain';
import {
    API_METHOD,
    backAPI,
    bxAPI,
    EBACK_ENDPOINT,
    getBxService,
} from '@workspace/api';
import {
    AuthData,
    B24Frame,
    initializeB24Frame,
    Result,
} from '@bitrix24/b24jssdk';
import { AxiosError } from 'axios';
import { IBXUser } from '../../domain/interfaces/bitrix.interface';
import {
    Placement,
    PlacementPlace,
} from '../../../../bx/src/type/placement-type';
import { CustomPlacement } from '../../domain/interfaces/bitrix-placement.intreface';
import { BitrixBatchBackApiHelper } from '../inner-api-helper/bitrix-batch-back-api-helper';
import { BXInitializedDto } from '../dto/bx-initialized.dto';
import type { BitrixInitOptions } from '../dto/bx-init-options';
import { BxFrameAuth } from '../dto/bx-frame-auth';
import type { BxSelectedUser } from '../dto/bx-selected-user';
import { portalHostname, toBxFrameAuth } from '../lib/frame-auth.util';
import { isFrameMeasurable } from '../lib/frame-size.util';
import { toBxSelectedUser } from '../lib/selected-user.util';
export enum BxAuthType {
    TOKEN = 'token',
    HOOK = 'hook',
}

export class BitrixBaseApi {
    private bx!: B24Frame;
    private inFrame: boolean = false;
    private initialized: boolean = false;
    public domain!: string;
    public user!: IBXUser;
    public authType: BxAuthType = BxAuthType.HOOK;
    /** Загрузка пользователя фрейма; вне фрейма и до init — уже готова */
    private userReady: Promise<void> = Promise.resolve();

    private cmdBatch: Record<string, any> = {};

    /**
     * Работа через сервер при отказе Битрикса по правам: приложение
     * подключает транспорт (`serverMode.connect`), дальше вызовы фрейма
     * сами уходят на сервер после первого «нет доступа».
     */
    public readonly serverMode = new BitrixServerMode();

    /**
     * Отладочные дампы ответов Битрикса в консоль.
     *
     * По умолчанию выключены: каждый вызов печатал полный ответ — это шум
     * в проде и данные клиентов в консоли браузера. Включаются на время
     * разбора: NEXT_PUBLIC_BITRIX_DEBUG=1 либо в DevTools —
     * localStorage.setItem('bitrix_debug', '1') и перезагрузка.
     */
    private readonly isDebug: boolean =
        process.env.NEXT_PUBLIC_BITRIX_DEBUG === '1' ||
        (typeof window !== 'undefined' &&
            (() => {
                try {
                    return window.localStorage?.getItem('bitrix_debug') === '1';
                } catch {
                    return false;
                }
            })());

    private debugDump(label: string, payload: unknown): void {
        if (!this.isDebug) return;
        console.log(label);
        console.log(payload);
    }

    private readonly logger = {
        log: (message: string) => console.log(message),
        error: (message: string) => console.error(message),
        warn: (message: string) => console.warn(message),
    };
    constructor(
        private readonly telegramBot: {
            sendMessageAdminError: (message: string) => Promise<void>;
        },
    ) {}

    async init(
        domain: string,
        user: IBXUser,
        options: BitrixInitOptions = {},
    ) {
        // Шаг 1: поднимаем фрейм. Только реальная ошибка инициализации
        // фрейма означает, что мы НЕ в Битриксе (standalone / нет B24).
        //
        // ВАЖНО: здесь НЕТ setRestrictionManagerParams(). Канонический init
        // фрейма — просто initializeB24Frame(). Кастомный rate-limit загонял
        // КАЖДЫЙ вызов в backoff-ретраи до «All attempts exhausted», так и не
        // дойдя до HTTP. Подробности: packages/bitrix/BITRIX_V2_SDK_GUIDE.md
        try {
            this.bx = await initializeB24Frame();
            this.inFrame = true;
        } catch (error) {
            this.inFrame = false;
            this.domain = domain;
            this.user = user;
            this.logger.error(`Error initializing B24 frame: ${error}`);
            return;
        }

        // Шаг 2: тянем данные пользователя. Домен при этом выставляется сразу,
        // без сети: он берётся из auth-данных фрейма.
        this.userReady = this.loadUser(
            domain,
            user,
            options.strictUser === true,
        );
        // deferUser: приложение само дождётся пользователя через whenUser()
        if (!options.deferUser) await this.userReady;
    }

    /**
     * Пользователь фрейма. Падение REST НЕ должно сбрасывать inFrame — иначе
     * приложение решает, что оно вне фрейма, и улетает в бесконечный редирект
     * на /none-auth. Не отклоняется: при сбое остаются запасные домен и
     * пользователь из init (кроме strictUser — тогда пользователя нет).
     */
    private async loadUser(
        domain: string,
        user: IBXUser,
        strict: boolean,
    ): Promise<void> {
        try {
            await this.getInitialized();
        } catch (error) {
            this.logger.error(`Error fetching current user: ${error}`);
            // strictUser: запасных значений во фрейме нет — решает приложение
            if (strict) return;
            if (!this.user) this.user = user;
            if (!this.domain) this.domain = domain;
        }
    }

    /**
     * Пользователь фрейма, когда он загружен. Без `deferUser` и вне фрейма
     * отвечает сразу. null — Битрикс пользователя не отдал.
     */
    public whenUser(): Promise<IBXUser | null> {
        return this.userReady.then(() => this.user ?? null);
    }

    public getDomain() {
        return this.domain;
    }
    public getUser() {
        return this.user as IBXUser;
    }
    public getInitializedData(): BXInitializedDto {
        return {
            inFrame: this.inFrame,
            initialized: this.initialized,
            domain: this.domain,
            user: this.user,
        };
    }
    public getPlacement(): Placement | CustomPlacement | null {
        if (this.inFrame) {
            return {
                options: this.bx.placement.options,
                placement: this.bx.placement.title as PlacementPlace,
            };
        }
        return null;
    }
    public getFit() {
        if (this.inFrame) {
            return this.bx.parent.fitWindow();
        }
        return null;
    }

    /**
     * Подгонка фрейма под контент с нижней границей.
     *
     * Отличие от `getFit()` в одном: у фрейма появляется минимальный размер.
     * Это нужно на маленьких мониторах, где встройка-вкладка выдаёт узкий
     * блок и приложение оказывается в щели.
     *
     * Размеры НЕ считаем от `window.screen`: экран — это физический монитор, он
     * ничего не знает ни про масштабирование системы, ни про то, что окно
     * браузера занимает половину рабочего стола. Ровно на этом ползла ширина в
     * старом конструкторе (`resizeWindow(screen.width * 0.73, …)`). Высоту и
     * ширину считает сам SDK по узлу контента, а мы задаём только пол.
     */
    public resizeToContent(
        node?: HTMLElement | null,
        minHeight?: number,
        minWidth?: number,
    ) {
        if (!this.inFrame) return null;
        /*
         * Скрытый фрейм (переключили вкладку карточки и вернулись) мерить
         * нечем: SDK отклоняет промис «Wrong width:number = 0», а
         * необработанное отклонение роняло весь экран в «Что-то пошло не
         * так». Подгонка придёт сама, когда фрейм снова покажут.
         */
        if (!isFrameMeasurable()) return null;
        /*
         * Ширину чаще всего НЕ задаём (её выбирает контейнер карточки), но
         * передавать её `undefined` нельзя: SDK превращает пропуск в 0 и
         * отвечает «Wrong width:number = 0» — во встройке-вкладке это
         * сыпалось на каждую подгонку. Нет ширины — зовём без неё.
         */
        const resized =
            typeof minWidth === 'number' && minWidth > 0
                ? this.bx.parent.resizeWindowAuto(node, minHeight, minWidth)
                : this.bx.parent.resizeWindowAuto(node, minHeight);
        // Отказ подгонки — не поломка приложения: фрейм могли скрыть между
        // замером и ответом родителя. Гасим, а не отдаём наверх.
        return resized.catch((): null => null);
    }

    /**
     * Фрейм на всю ширину блока и ровно заданной высоты — для приложений со
     * своим скроллом внутри (шапка закреплена, листается содержимое).
     *
     * Ширину выбирает Битрикс: `fitWindow` растягивает фрейм на всю
     * доступную ширину, и её мы передаём дальше как есть. Своих расчётов от
     * `window.screen` нет — на них ползла ширина в старом конструкторе.
     * Высоту ставит `resizeWindow`: в отличие от `fitWindow` он умеет и
     * уменьшать фрейм.
     */
    public async fitToHeight(height: number): Promise<boolean> {
        if (!this.inFrame || !isFrameMeasurable()) return false;
        try {
            await this.bx.parent.fitWindow();
            const width = document.documentElement.clientWidth;
            if (!width) return false;
            await this.bx.parent.resizeWindow(width, Math.round(height));
            return true;
        } catch {
            // фрейм скрыли между замером и ответом родителя — подгоним при показе
            return false;
        }
    }

    /** Прокрутка РОДИТЕЛЬСКОЙ страницы: вернуть встройку в поле зрения. */
    public scrollParentTo(scroll = 0) {
        if (this.inFrame) {
            return this.bx.parent.scrollParentWindow(scroll);
        }
        return null;
    }

    /**
     * Открывает путь портала (`/crm/deal/details/12/`) СЛАЙДЕРОМ поверх
     * Битрикса. Новая вкладка здесь неуместна: приложение живёт во фрейме
     * карточки, и уводить менеджера с неё нельзя — закрыв слайдер, он
     * возвращается ровно туда, где был.
     *
     * Вне фрейма (dev-запуск) возвращает false — вызывающий сам решает,
     * открыть обычную ссылку или ничего не делать.
     */
    public async openSlider(path: string, width = 950): Promise<boolean> {
        if (!this.inFrame) return false;
        try {
            await this.bx.slider.openPath(this.bx.slider.getUrl(path), width);
            return true;
        } catch (error) {
            this.logger.warn(`openSlider(${path}) не выполнен: ${String(error)}`);
            return false;
        }
    }

    /**
     * Сотрудник из штатного окна выбора (`BX24.selectUser`): список, поиск и
     * отделы рисует сам портал поверх страницы.
     *
     * null — никого не выбрали или приложение открыто вне фрейма. Окно
     * закрыли крестиком — портал может не ответить совсем, поэтому крутилку
     * на время выбора не ставим.
     */
    public async selectUser(): Promise<BxSelectedUser | null> {
        if (!this.inFrame) return null;
        try {
            return toBxSelectedUser(await this.bx.dialog.selectUser());
        } catch (error) {
            this.logger.warn(`selectUser не выполнен: ${String(error)}`);
            return null;
        }
    }

    /**
     * Auth-данные фрейма для обмена на portal-context сессию бэка
     * (`POST /api/auth/portal-session`): access_token, хост портала,
     * member_id. Вне фрейма — null. Null и во фрейме, если срок
     * access_token уже вышел: SDK отдаёт `false`, пока токен не обновлён
     * REST-вызовом или `refreshFrameAuth()`.
     */
    public getFrameAuth(): BxFrameAuth | null {
        if (!this.inFrame) return null;
        const authData = this.bx.auth.getAuthData() as false | AuthData;
        return authData ? toBxFrameAuth(authData) : null;
    }

    /**
     * Обновить протухший access_token фрейма через родительское окно
     * (`BX24.refreshAuth`) и отдать свежие auth-данные. Вне фрейма или при
     * отказе портала — null: вызывающий решает, что делать без сессии.
     */
    public async refreshFrameAuth(): Promise<BxFrameAuth | null> {
        if (!this.inFrame) return null;
        try {
            const authData = (await this.bx.auth.refreshAuth()) as
                | false
                | AuthData;
            return authData ? toBxFrameAuth(authData) : null;
        } catch (error) {
            this.logger.warn(
                `refreshFrameAuth не выполнен: ${String(error)}`,
            );
            return null;
        }
    }

    private async getInitialized() {
        if (this.inFrame) {
            const authData = this.bx.auth.getAuthData() as false | AuthData;
            if (!authData) return this.domain;
            this.domain = portalHostname(authData.domain);
            this.user = (await this.getCurrentUser()) as IBXUser;
            this.initialized = true;
        }
        return this.initialized;
    }
    /**
     * Текущий пользователь фрейма. Только iframe знает, кто открыл приложение
     * (бэкенд по вебхуку вернёт владельца интеграции, а не этого человека).
     */
    private async getCurrentUser() {
        let currentUser = null as null | IBXUser;
        const currentUserData = await this.bx.actions.v2.call.make<IBXUser>({
            method: 'user.current',
        });
        if (currentUserData && currentUserData.isSuccess) {
            currentUser = currentUserData.getData()
                ?.result as unknown as IBXUser;
        }
        return currentUser;
    }

    private dictToQueryString(
        method: string,
        data: Record<string, any>,
    ): string {
        // this.logger.log(`Converting data to query string for method: ${method}`);
        const queryParts: string[] = [];

        const processItem = (key: string, value: any) => {
            key = key.trim();
            if (value && typeof value === 'object' && !Array.isArray(value)) {
                for (const [subKey, subValue] of Object.entries(value)) {
                    processItem(`${key}[${subKey.trim()}]`, subValue);
                }
            } else if (Array.isArray(value)) {
                value.forEach((item, index) => {
                    if (typeof item === 'object') {
                        for (const [subKey, subValue] of Object.entries(item)) {
                            processItem(
                                `${key}[${index}][${subKey.trim()}]`,
                                subValue,
                            );
                        }
                    } else {
                        queryParts.push(`${key}[]=${item}`);
                    }
                });
            } else {
                queryParts.push(`${key}=${value}`);
            }
        };

        for (const [key, value] of Object.entries(data)) {
            processItem(key, value);
        }

        const queryString = `${method}?${queryParts.join('&')}`;
        // this.logger.log(`Generated query string: ${queryString}`);
        return queryString;
    }

    addCmdBatchType<
        NAMESPACE extends keyof BXApiSchema,
        ENTITY extends keyof BXApiSchema[NAMESPACE],
        METHOD extends keyof BXApiSchema[NAMESPACE][ENTITY],
    >(
        cmd: string,
        namespace: NAMESPACE,
        entity: ENTITY,
        method: METHOD,
        data: TBXRequest<NAMESPACE, ENTITY, METHOD>,
    ) {
        let resultMethod = `${String(namespace)}.${String(entity)}.${String(method)}`;
        if (namespace === EBxNamespace.WITHOUT_NAMESPACE) {
            resultMethod = `${String(entity)}.${String(method)}`;
        }

        if (!this.cmdBatch[cmd]) {
            this.cmdBatch[cmd] = {
                method: resultMethod,
                params: data,
            };
        }
    }

    getCmdBatch(): Record<string, string> {
        return this.cmdBatch;
    }

    async callType<
        NAMESPACE extends keyof BXApiSchema,
        ENTITY extends keyof BXApiSchema[NAMESPACE],
        METHOD extends keyof BXApiSchema[NAMESPACE][ENTITY],
    >(
        namespace: NAMESPACE,
        entity: ENTITY,
        method: METHOD,
        data: TBXRequest<NAMESPACE, ENTITY, METHOD>,
    ): Promise<IBitrixResponse<TBXResponse<NAMESPACE, ENTITY, METHOD>>> {
        let resultMethod = `${String(namespace)}.${String(entity)}.${String(method)}`;
        if (namespace === EBxNamespace.WITHOUT_NAMESPACE) {
            resultMethod = `${String(entity)}.${String(method)}`;
        }

        try {
            // // const response = await firstValueFrom(
            // //     this.httpService.post(url, data, this.axiosOptions),
            // // ) as AxiosResponse<IBitrixResponse<TBXResponse<NAMESPACE, ENTITY, METHOD>>>;
            // // this.logger.log(`API call successful: ${JSON.stringify(resultMethod)}`);
            // const response = await bxAPI.getProtectedMethod(resultMethod, data as object, this.domain)

            // return response.data as IBitrixResponse<TBXResponse<NAMESPACE, ENTITY, METHOD>>;
            return (await this.callMethod(
                resultMethod,
                data,
            )) as IBitrixResponse<TBXResponse<NAMESPACE, ENTITY, METHOD>>;
        } catch (err) {
            const error = err as AxiosError;
            await this.telegramBot.sendMessageAdminError(
                `Bitrix call error: ${JSON.stringify(error?.response?.data || error)}`,
            );
            throw error;
        }
    }

    private async callMethod<
        NAMESPACE extends keyof BXApiSchema,
        ENTITY extends keyof BXApiSchema[NAMESPACE],
        METHOD extends keyof BXApiSchema[NAMESPACE][ENTITY],
    >(
        method: string,
        data: TBXRequest<NAMESPACE, ENTITY, METHOD>,
    ): Promise<IBitrixResponse<TBXResponse<NAMESPACE, ENTITY, METHOD>>> {
        let result = null as null | any;
        let response = null;

        if (this.inFrame) {
            type Answer = IBitrixResponse<TBXResponse<NAMESPACE, ENTITY, METHOD>>;
            if (this.serverMode.isActive) {
                return (await this.serverMode.call(method, data)) as Answer;
            }
            try {
                const bxRresponse = (await observeBitrixCall(() =>
                    this.bx.callMethod(method, data as object, -1),
                )) as Result;
                response = bxRresponse.getData() as Answer;
                this.debugDump('BITRIX RESPONSE CALL METHOD', response);
                return response;
            } catch (error) {
                if (!this.serverMode.canTakeOver(error)) throw error;
                return (await this.serverMode.takeOver(
                    method,
                    data,
                    error,
                )) as Answer;
            }
        } else {
            const bxReqHookData = {
                domain: this.domain,
                method,
                bxData: data,
                authType: this.authType,
            };

            const backReponse = await backAPI.service<
                IBitrixResponse<TBXResponse<NAMESPACE, ENTITY, METHOD>>
            >(EBACK_ENDPOINT.BITRIX_METHOD, API_METHOD.POST, bxReqHookData);

            result = backReponse?.data || null;
            this.debugDump('BACK RESPONSE CALL METHOD', result);
            return result;
        }
    }

    /**
     * Возвращает уже развёрнутый `result` ответа Bitrix (без обёртки
     * `{ result, time }`) — одинаково во фрейме и в dev-режиме через back.
     *
     * @deprecated Аварийный люк. В приложениях запрещён ESLint-правилом
     * (`no-restricted-syntax` в eslint-config/next): используйте типизированные
     * доменные сервисы (`bitrix.<domain>.<method>`), недостающие методы
     * добавляются в пакет по образцу back/libs/bitrix.
     */
    public async call<T>(method: string, data: any): Promise<any> {
        let result = null as null | any;
        let response = null;

        if (this.inFrame) {
            let bxData: any;
            if (this.serverMode.isActive) {
                bxData = await this.serverMode.call(method, data);
            } else {
                try {
                    const bxRresponse = (await observeBitrixCall(() =>
                        this.bx.callMethod(method, data as object, -1),
                    )) as Result;
                    bxData = bxRresponse.getData();
                } catch (error) {
                    if (!this.serverMode.canTakeOver(error)) throw error;
                    bxData = await this.serverMode.takeOver(method, data, error);
                }
            }
            response = (bxData?.result ?? bxData) as T;
            this.debugDump('BITRIX RESPONSE CALL METHOD', response);
            return response;
        } else {
            const bxReqHookData = {
                domain: this.domain,
                method,
                bxData: data,
                authType: this.authType,
            };
            const backReponse = await backAPI.service<T>(
                EBACK_ENDPOINT.BITRIX_METHOD,
                API_METHOD.POST,
                bxReqHookData,
            );
            const backData = backReponse?.data as any;
            result = backData?.result ?? backData ?? null;
            this.debugDump('BACK RESPONSE CALL METHOD', result);
            return result as T;
        }
    }
    /**
     *
     * @returns
     * Возвращает массив ответов от битрикса без cmd key всех пачек > 50
     */
    public async callBatchByChunk(): Promise<IBitrixBatchResponseResult[]> {
        if (this.inFrame && this.serverMode.isActive) {
            // Как у SDK: результаты успешных команд по порядку, без ключей.
            const commands = { ...this.cmdBatch };
            const result = await this.serverMode.batch(commands);
            this.cmdBatch = {};
            return Object.keys(commands)
                .filter(key => key in result)
                .map(key => result[key]) as IBitrixBatchResponseResult[];
        }
        if (this.inFrame) {
            // Тип — тот же, что у значений cmdBatch: внутри замыкания вывод
            // "растущего" массива не работает.
            const commands: Array<(typeof this.cmdBatch)[string]> = [];
            for (const key in this.cmdBatch) {
                commands.push(this.cmdBatch[key]);
            }
            const bxResponse = (await observeBitrixCall(() =>
                this.bx.callBatchByChunk(commands, false),
            )) as Result;
            const result = bxResponse.getData();
            this.debugDump('BITRIX RESPONSE CALL BATCH', result);
            this.cmdBatch = {};
            return result;
        }
        const devBatchService = new BitrixBatchBackApiHelper(
            this.telegramBot,
            this.domain,
            this.user,
            this.cmdBatch,
        );
        const result = await devBatchService.callBatchWithConcurrency();
        this.debugDump('RESULT BACK CALL BATCH', result);
        this.cmdBatch = {};
        return result;
    }

    /**
     *
     * @returns
     * Возвращает объект с ключами cmd и результатом в dev - всех пачек во фрейме не больше 50
     */
    public async callBatch(): Promise<any> {
        if (this.inFrame) {
            const commands = this.cmdBatch;
            if (this.serverMode.isActive) {
                const result = await this.serverMode.batch(commands);
                this.debugDump('SERVER RESPONSE CALL BATCH', result);
                this.cmdBatch = {};
                return result;
            }
            const bxResponse = (await observeBitrixCall(() =>
                this.bx.callBatch(commands, false),
            )) as Result;
            // Отказ по правам в пакете — досылаем упавшие команды через
            // сервер и дальше работаем через него.
            const result = await this.serverMode.completeFrameBatch(
                commands,
                (bxResponse.getData() ?? {}) as Record<string, unknown>,
                bxResponse.errors,
            );
            this.debugDump('BITRIX RESPONSE CALL BATCH', result);

            this.cmdBatch = {};
            return result;
        }

        const devBatchService = new BitrixBatchBackApiHelper(
            this.telegramBot,
            this.domain,
            this.user,
            this.cmdBatch,
        );
        const result = await devBatchService.callBatchWithConcurrency();
        this.debugDump('RESULT BACK CALL BATCH', result);
        this.cmdBatch = {};
        return result;
    }

    // private async callBatchWithConcurrency(limit = 3): Promise<any> {
    //     this.logger.log(`Calling batch async with concurrency limit: ${limit}`);

    //     const commands = Object.entries(this.cmdBatch);
    //     const results: any = {};

    //     let index = 0;

    //     const runBatch = async (): Promise<void> => {
    //         while (index < commands.length) {
    //             const start = index;
    //             index += 50;
    //             const batch = commands.slice(start, index);

    //             const result = await this.executeBatch(batch);

    //             if (result && typeof result === 'object' && 'result' in result) {
    //
    //                 for (const key in result.result) {
    //                     results[key] = result.result[key]
    //                 }
    //             } else {
    //                 this.logger.warn(`Skipping failed batch at index ${start}`);
    //             }
    //             // 💤 Задержка между вызовами

    //             await this.sleep(100);
    //         }
    //     };

    //     // Запускаем до `limit` параллельных воркеров
    //     await Promise.all(Array(limit).fill(0).map(() => runBatch()));

    //     this.cmdBatch = {};
    //     return results;
    // }

    // private async executeBatch(batch: [string, { method: string, params: any }][]) {
    //     // this.logger.log(`Executing batch of ${batch.length} commands`);
    //     const cmd: Record<string, string> = {};
    //     for (const [key, val] of batch) {

    //         const url = this.dictToQueryString(val.method, val.params);
    //         cmd[key] = url;
    //     }

    //     const payload = { halt: 0, cmd };

    //     try {
    //         this.logger.log(`Making batch request to: ${this.domain}`);
    //         // const response = await firstValueFrom(
    //         //     this.httpService.post(url, payload, this.axiosOptions),
    //         // ) as AxiosResponse<IBitrixBatchResponse>;
    //         // if (!this.inFrame) {
    //         const bxReqHookData = {
    //             domain: this.domain,
    //             method: 'batch',
    //             bxData: payload
    //         };
    //         const response = await backAPI.service<{ result: IBitrixBatchResponseResult }>(
    //             EBACK_ENDPOINT.BITRIX_METHOD,
    //             API_METHOD.POST,
    //             bxReqHookData
    //         )
    //         const result = response.data.result as IBitrixBatchResponseResult
    //
    //         // return result.data
    //         // }
    //         // const response = await this.bx.callBatch(payload) as Result;
    //         // const responseResult = response.getData();
    //         // const result = responseResult.data.result as IBitrixBatchResponseResult;
    //         // this.logger.log(`Batch request successful: ${JSON.stringify(result)}`);
    //         // this.logger.log(`Domain: ${this.domain}`);
    //         const batchResultsCount = Object.keys(result?.result).length;
    //         this.logger.log(`Batch results count: ${batchResultsCount}`);
    //         await this.handleBatchErrors(result, 'executeBatch');
    //         return result;
    //     } catch (err) {
    //         const error = err as AxiosError;
    //         const msg = error?.response?.data || error;
    //         this.logger.error(`Execute batch failed: ${JSON.stringify(msg)}`);
    //         await this.telegramBot.sendMessageAdminError(
    //             `Execute batch failed: ${JSON.stringify(error)}`
    //         );
    //         return error;
    //     }
    // }
    private clearResult(result: IBitrixBatchResponseResult[]) {
        const results = [] as any[];
        result.map(res => {
            if (Object.keys(res.result).length > 0) {
                for (const key in res.result) {
                    results.push(res.result[key]);
                }
            }
        });
        return results;
    }
    // private async handleBatchErrors(result: IBitrixBatchResponseResult, context = 'Batch error'): Promise<void> {
    //     if (!result?.result_error) return;
    //     this.logger.log(`
    //   success
    //   Domain:
    //   ${this.domain}
    //   `);

    //     const errorEntries = Object.entries(result.result_error);
    //     for (const [key, error] of errorEntries) {
    //         const message = `[${context}] Ошибка в ${key}: ${JSON.stringify(error)}

    //   Domain: ${this.domain}
    //   `;
    //         this.logger.log(`result_error: ${message}`);
    //         await this.telegramBot.sendMessageAdminError(message);

    //     }
    // }

    // private async sleep(ms: number): Promise<void> {
    //     return new Promise(resolve => setTimeout(resolve, ms));
    // }
}
