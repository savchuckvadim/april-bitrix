/**
 * Алиасы generated DTO пакета @workspace/nest-konstructor-api —
 * единственное место знания об именах DTO (переименование на бэке
 * трогает только этот файл). UI/слайсы используют доменные типы из types.ts.
 */
import type { InitComplectDto } from '@workspace/nest-konstructor-api';

/**
 * Комплект init v2. `codes.consalting` в клиенте ещё не сгенерирован (бэк
 * отдаёт поле с выкладки «Советов экспертов»); после генерации остаётся
 * простой алиас InitComplectDto.
 */
export type InitV2ComplectDto = Omit<InitComplectDto, 'codes'> & {
    codes: InitComplectDto['codes'] & { consalting?: string[] };
};

export type {
    KonstructorInitDataDto as InitV2Data,
    InfoGroupsDto as InitV2InfoGroupDto,
    RegionInitDto as InitV2RegionDto,
    ContractDto as InitV2ContractDto,
    SupplyInitDto as InitV2SupplyDto,
    PriceInitDto as InitV2PriceDto,
    MeasureInitDto as InitV2MeasureDto,
    ServicesInitDto as InitV2ServicesDto,
    KServiceItemDto as InitV2ServiceDto,
} from '@workspace/nest-konstructor-api';
