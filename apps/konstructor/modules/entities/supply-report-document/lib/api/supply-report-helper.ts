import {
    getKonstructor,
    getKonstructorDocumentSupplyReport,
    type DocumentSupplyReportGenerateResponseDto,
    type InitSupplyResponseDto,
    type SupplyReportFormRequestDto,
    type SupplyReportFormResponseDto,
} from '@workspace/nest-konstructor-api';
import type { InitSupplyRequest, SupplyReportGenerateRequest } from '../../model/dto';

/** Единственное место со сгенерированным клиентом отчёта о поставке и init-supply. */
export class SupplyReportHelper {
    private report = getKonstructorDocumentSupplyReport();
    private konstructor = getKonstructor();

    /** 15 полей формы с портальной настройкой обязательности */
    async form(request: SupplyReportFormRequestDto): Promise<SupplyReportFormResponseDto> {
        return this.report.documentSupplyReportForm(request);
    }

    /** Отчёт (Word или PDF по `format`) + комментарий в таймлайн */
    async generate(request: SupplyReportGenerateRequest): Promise<DocumentSupplyReportGenerateResponseDto> {
        return this.report.documentSupplyReportGenerateDocument(request);
    }

    /** Заявка RPA «Поставка»: создать или обновить, файлы в сделку, таймлайн по участникам */
    async initSupply(request: InitSupplyRequest): Promise<InitSupplyResponseDto> {
        return this.konstructor.initSupplyInitSupply(request);
    }
}
