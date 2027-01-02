// Глубокие импорты файлов-констант: баррель pbx-data тянет class-энтити
import { PBX_SALES_EVENT_FIELD_CODES } from '@workspace/pbx-data/entities/field/type/sales/event/pbx-sales-event-field.type';

export type SupplyFormStatus = 'idle' | 'loading' | 'ready' | 'error';
export type SupplyGenerateStatus = 'idle' | 'generating' | 'done' | 'error';
/**
 * Поиск открытой заявки RPA: ещё не закончен, закончен (номер лежит в `rpaId`,
 * null — открытой нет) или Битрикс не ответил.
 */
export type SupplyRpaSearchStatus = 'pending' | 'done' | 'failed';

/**
 * Формат отчёта о поставке (поле `format` запроса generate-document):
 * `docx` — Word и PDF из него через LibreOffice, `pdf` — сразу PDF без Word.
 */
export const SUPPLY_REPORT_FORMAT = { DOCX: 'docx', PDF: 'pdf' } as const;
export type SupplyReportFormat = (typeof SUPPLY_REPORT_FORMAT)[keyof typeof SUPPLY_REPORT_FORMAT];
/** Без выбора менеджера отчёт собирается как раньше: Word */
export const SUPPLY_REPORT_DEFAULT_FORMAT: SupplyReportFormat = SUPPLY_REPORT_FORMAT.DOCX;

/** Приложенный менеджером файл формы (договор / счёт): храним base64 — так уходит на бэк. */
export interface SupplyFormFile {
    filename: string;
    base64: string;
}

export interface SupplyGenerateResult {
    status: SupplyGenerateStatus;
    error: string | null;
    /** Ссылка на DOCX отчёта */
    link: string | null;
    /** Адрес файла отчёта для бэка: по нему файл берут заявка RPA и передача в отдел сервиса */
    file: string | null;
    /** Заявка RPA «Поставка», если процесс запускали */
    rpaId: number | null;
    /** Заявка создана, но что-то до неё не дошло: файлы на Диск, контакты в сделку */
    warnings: string[];
    /** Номер счёта, напечатанный в готовом отчёте; пусто — номера в нём нет */
    printedInvoiceNumber: string;
}

/** Коды select-полей, за которыми прячутся зависимые поля группы (легаси SUPPLY_COMPONENTS) */
export const SUPPLY_TRIGGER_CODES = ['is_contract_done', 'is_invoice_done'] as const;
export const SUPPLY_FILE_CODES = ['current_contract', 'current_invoice'] as const;

/**
 * Где значение поля блока «Поставка» живёт между открытиями сделки: в поле
 * сделки с тем же pbx-кодом, в черновике слепка сделки или нигде (файл, для
 * которого поля сделки на портале нет).
 */
export type SupplyFieldStore = 'deal' | 'draft' | 'none';

/** Имя файла, который лежит в поле сделки: сам Битрикс его в поле не отдаёт. */
export interface SupplyDraftFile {
    /** id файла в поле сделки: файл заменили в карточке — имя уже не его */
    fileId: number;
    name: string;
}

/** Значение поля в черновике: текст, код выбранного варианта или имя файла. */
export type SupplyDraftValue = string | { code: string } | SupplyDraftFile;

/**
 * Черновик блока «Поставка»: значения полей, которым нет места в сделке, по
 * коду поля. Лежит в слепке сделки и сохраняется вместе со сборкой.
 */
export type SupplyReportDraft = Record<string, SupplyDraftValue>;

/**
 * Поля компании в отчёте (легаси allowedFullReport для gsr): тип клиента,
 * категория, статус, источник, конкуренты, информация о поставке, менеджеры.
 * Поля, которых нет на портале, в payload не попадают.
 */
export const SUPPLY_REPORT_COMPANY_CODES: string[] = [
    PBX_SALES_EVENT_FIELD_CODES.op_client_type,
    PBX_SALES_EVENT_FIELD_CODES.op_category,
    PBX_SALES_EVENT_FIELD_CODES.op_client_status,
    PBX_SALES_EVENT_FIELD_CODES.op_source_select,
    PBX_SALES_EVENT_FIELD_CODES.op_concurents,
    PBX_SALES_EVENT_FIELD_CODES.supply_information,
    PBX_SALES_EVENT_FIELD_CODES.manager_op,
    PBX_SALES_EVENT_FIELD_CODES.manager_tmc,
];

/**
 * Поле компании «Менеджер ОП», которое отчёт печатает строкой «Менеджер».
 * Поле хранит ID сотрудника: в печать уходит его имя, в заявку RPA — сам ID.
 */
export const SUPPLY_REPORT_MANAGER_CODE: string = PBX_SALES_EVENT_FIELD_CODES.manager_op;

/** Код поля сделки с id комплектов в АРМ (легаси getComplectArmIdsValue); в каноне нет */
export const RPA_ARM_COMPLECT_CODE = 'rpa_arm_complect_id';
