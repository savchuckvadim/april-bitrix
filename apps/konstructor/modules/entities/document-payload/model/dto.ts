import type {
    ComplectDto,
    ComplectInfoblockValueDto,
    ContractDto,
    ContractGarantSectionDto,
    DocumentVariantDto,
    InfoblockGroupType,
    OfferAlternativeSetComplectsDto,
    OfferComparisonSideDto,
    OfferComplectSectionDto,
    OfferWordByTemplateGenerateDto,
    ProductDto,
    ProductRowDto,
    ProductRowFullSetsDto,
    ProductRowSetDto,
    RowPriceDto,
    SupplyDto,
} from '@workspace/nest-konstructor-api';

/**
 * Легаси-формы payload документов (generated DTO бэка konstructor) под
 * стабильными именами. Домен конструктора в них переводит адаптер
 * `lib/*` — бэк принимает эти формы для КП, договора и отчёта о поставке.
 */
export type DocComplectGroup = ComplectDto;
export type DocInfoblock = ComplectInfoblockValueDto;
export type DocGroupType = InfoblockGroupType;
export type DocContract = ContractDto;
export type DocSupply = SupplyDto;
export type DocProduct = ProductDto;
export type DocRow = ProductRowDto;
export type DocRowPrice = RowPriceDto;
export type DocRowSet = ProductRowSetDto;
export type DocRowSets = ProductRowFullSetsDto;

/**
 * Комплект общего набора со своим наполнением: по нему КП печатает раздел «по
 * комплектам». `title` — название строки в таблице цен, `supplyName` — её
 * поставка.
 */
export type DocComplectSection = OfferComplectSectionDto;

/**
 * Комплект общего набора в договоре: тот же раздел и `rowIndex` — место строки
 * Гаранта в `rows` запроса (с нуля). По строке бэк печатает вид размещения,
 * примечание к нему и число доступов.
 */
export type DocGarantSection = ContractGarantSectionDto;

/**
 * Наполнение одного набора для сравнения. `setNumber` и `title` совпадают с
 * номером и заголовком набора в таблице цен (`setId` его строк и «Набор N»);
 * бэк их со строками цен не сверяет, соответствие обеспечивает сборка
 * (doc-set-numbers). `setNumber` — целое от 1: нулевой или дробный даёт 400 на
 * весь запрос.
 */
export type DocAlternativeSetComplects = OfferAlternativeSetComplectsDto;

/**
 * Одна колонка таблицы сравнения двух наполнений: название комплекта
 * (комплектов набора), поставка и наполнение всего набора. По `total` под
 * составом печатается строка «Стоимость»: сумма и срок.
 */
export type DocComparisonSide = OfferComparisonSideDto;

/**
 * Необязательные поля наполнения в теле КП и участника-варианта:
 *  - `complects` есть, когда в общем наборе два и больше комплекта с наполнением;
 *  - `alternativeComplects` есть, когда менеджер включил показ и хотя бы у одного
 *    набора для сравнения есть комплект с наполнением;
 *  - `complectsComparison` — две стороны таблицы «Сравнение комплектов»: слева
 *    общий набор, справа набор для сравнения; есть, когда таблица включена.
 */
export type DocComplectsFields = Pick<
    OfferWordByTemplateGenerateDto,
    'complects' | 'alternativeComplects' | 'complectsComparison'
>;

export type OfferGenerateRequest = OfferWordByTemplateGenerateDto;
/**
 * Вариант комплекта в документе: участник КП (generate-multi, PDF) и
 * спецификация общего договора. `lt` — тот же объект, что у формы договора:
 * бесплатная часть и платные пакеты.
 */
export type DocVariant = DocumentVariantDto;
export type OfferClientType = OfferWordByTemplateGenerateDto['clientType'];
export type OfferContractType = OfferWordByTemplateGenerateDto['contractType'];
export type OfferRecipient = OfferWordByTemplateGenerateDto['recipient'];
export type OfferManager = OfferWordByTemplateGenerateDto['manager'];
export type OfferInvoice = OfferWordByTemplateGenerateDto['invoice'];
