import { CreateComplectDto, CreateComplectDtoProductType, CreateComplectDtoType, GetComplectResponseDto } from "@workspace/nest-admin-api";

/** ID инфоблоков, которые сейчас входят в комплект */
export const getComplectInfoblockIds = (
    complect: Pick<GetComplectResponseDto, 'infoblocks'>
): string[] =>
    (complect.infoblocks ?? [])
        .map((infoblock) => infoblock.id?.toString() ?? '')
        .filter(Boolean);

export const getToCreateComplect = (
    complect: GetComplectResponseDto,
    productType: CreateComplectDtoProductType,
    type: CreateComplectDtoType
): CreateComplectDto => {
    const result: CreateComplectDto = {
        name: complect.name,
        weight: complect.weight,
        abs: complect.abs,
        number: complect.number,
        isChanging: complect.isChanging,
        color: complect.color,
        withDefault: complect.withDefault,
        withLt: complect.withLt,
        withABS: complect.withABS,
        withConsalting: complect.withConsalting,
        withServices: complect.withServices,
        productType: complect.productType as CreateComplectDtoProductType,
        // Текущий состав комплекта: сохранение основной формы не должно его терять
        infoblockIds: getComplectInfoblockIds(complect),
        fullName: complect.fullName,
        shortName: complect.shortName,
        code: complect.code,
        type: complect.type as CreateComplectDtoType,
    };
    return result;
};

/**
 * Данные для отправки основной формы: infoblockIds берём из исходного комплекта,
 * чтобы сохранение не стирало состав (в форме поле скрыто). При создании — [].
 */
export const buildComplectSubmitData = (
    data: CreateComplectDto,
    initialData?: CreateComplectDto
): CreateComplectDto => ({
    ...data,
    infoblockIds: initialData?.infoblockIds ?? data.infoblockIds ?? [],
});
