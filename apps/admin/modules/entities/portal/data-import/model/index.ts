import {
    DataImportFieldRowDtoColumn,
    DataImportFieldRowDtoStatus,
} from '@workspace/nest-admin-api';
import type {
    DataImportFieldCandidateDto,
    DataImportFieldInstallDto,
    DataImportFieldInstallResponseDto,
    DataImportFieldMappingSaveDto,
    DataImportFieldRowDto,
    DataImportFieldsResponseDto,
} from '@workspace/nest-admin-api';

/** Доменные алиасы generated-типов страницы «Импорт данных». */
export type DataImportFieldRow = DataImportFieldRowDto;
export type DataImportFieldsResponse = DataImportFieldsResponseDto;
export type DataImportFieldCandidate = DataImportFieldCandidateDto;
export type DataImportMappingRequest = DataImportFieldMappingSaveDto;
export type DataImportInstallRequest = DataImportFieldInstallDto;
export type DataImportInstallResponse = DataImportFieldInstallResponseDto;

/** Колонка импорта (runtime-объект orval — без magic strings). */
export const DATA_IMPORT_COLUMN = DataImportFieldRowDtoColumn;
export type DataImportColumn = DataImportFieldRowDtoColumn;

/** Состояние колонки на портале. */
export const DATA_IMPORT_FIELD_STATUS = DataImportFieldRowDtoStatus;
export type DataImportFieldStatus = DataImportFieldRowDtoStatus;
