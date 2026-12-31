import { customAxios, getKonstructorDeal } from '@workspace/nest-konstructor-api';
import type { SnapshotRecordDto, SnapshotUpsertDto } from '../../model/dto';
import type { SnapshotV2 } from '../../model/types';
import { toSnapshotBody } from '../v2/snapshot-body.util';
import type { V1Record } from '../v1/types';
import { findInnerDeal } from './inner-deal-find-helper';

/**
 * Слепки bx_document_deals через @workspace/nest-konstructor-api. Поиск
 * записи сделки — в соседнем inner-deal-find-helper: его делят со слайсом
 * вариантов, чтобы на входе не уходило два одинаковых запроса.
 * Конверт {resultCode, data} разворачивает customAxios пакета.
 */
export const hasSnapshotApi = true;

type InnerDealFindResponse = Awaited<ReturnType<ReturnType<typeof getKonstructorDeal>['innerDealFind']>>;

/**
 * Запись слепка и дописывание идут через `customAxios`: у сгенерированных
 * методов предела ожидания нет, а очередь записи (snapshotWritesOf) держит
 * следующие сохранения той же записи, пока запрос в полёте. По пределу запрос
 * обрывается ошибкой, и очередь идёт дальше; прежняя сборка не ляжет поверх
 * новой с опозданием. Сохранение несёт всю сборку, поэтому его предел длиннее.
 */
const DEAL_PATH = '/api/konstructor/deal';
const AMEND_TIMEOUT_MS = 8_000;
export const SAVE_TIMEOUT_MS = 20_000;

const toUpsertDto = (snapshot: SnapshotV2): SnapshotUpsertDto => {
    if (!snapshot.dealId) throw new Error('saveSnapshot: нет dealId');
    return {
        domain: snapshot.domain,
        dealId: snapshot.dealId,
        serviceSmartId: snapshot.serviceSmartId,
        ...toSnapshotBody(snapshot),
    };
};

/** SnapshotRecordDto — та же плоская запись v1; null и undefined parse-v1 переваривает одинаково. */
const toV1Record = (dto: SnapshotRecordDto): V1Record => dto;

export class SnapshotHelper {
    private api = getKonstructorDeal();

    /** null = слепка нет (нормальный флоу новой сделки) */
    async getSnapshot(
        domain: string,
        dealId: number,
        serviceSmartId?: number,
    ): Promise<V1Record | null> {
        const result = await findInnerDeal({ domain, dealId, serviceSmartId });
        return result.found && result.deal ? toV1Record(result.deal) : null;
    }

    /**
     * Слепок самой сделки прямо с сервера, чтобы дописать его и вернуть. Мимо
     * findInnerDeal: тот присоединился бы к чтению, начатому до последней записи,
     * и отдал бы прежнюю сборку. `serviceSmartId` — запись следующего периода
     * сервисного отдела. Бэк ответил записью другого периода — null: дописывать нечего.
     */
    async readOwnDealSnapshot(
        domain: string,
        dealId: number,
        serviceSmartId: number | null = null,
    ): Promise<V1Record | null> {
        const { found, deal } = await customAxios<InnerDealFindResponse>({
            url: DEAL_PATH,
            method: 'GET',
            params: { domain, dealId, ...(serviceSmartId ? { serviceSmartId } : {}) },
            timeout: AMEND_TIMEOUT_MS,
        });
        return found && deal && (Number(deal.serviceSmartId) || null) === serviceSmartId ? toV1Record(deal) : null;
    }

    /** Дописанная запись самой сделки → обратно на сервер. */
    async amendOwnDealSnapshot(snapshot: SnapshotV2): Promise<void> {
        await customAxios<SnapshotRecordDto>({
            url: DEAL_PATH,
            method: 'POST',
            data: toUpsertDto(snapshot),
            timeout: AMEND_TIMEOUT_MS,
        });
    }

    /** Все слепки сделки (обычный + сервисные смарты) */
    async listSnapshots(domain: string, dealId: number): Promise<V1Record[]> {
        const result = await this.api.innerDealList({ domain, dealId });
        return result.map(toV1Record);
    }

    /**
     * Сохранение слепка v2: сериализованный SnapshotV2 лежит в колонке rows
     * (детект при чтении — schemaVersion: 2), остальные v1-колонки null.
     * templateId дублируется в свою колонку (чиним легаси-асимметрию).
     */
    async saveSnapshot(snapshot: SnapshotV2): Promise<void> {
        // та же ручка, что innerDealUpsert, но с пределом ожидания
        await customAxios<SnapshotRecordDto>({
            url: DEAL_PATH,
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            data: toUpsertDto(snapshot),
            timeout: SAVE_TIMEOUT_MS,
        });
    }
}
