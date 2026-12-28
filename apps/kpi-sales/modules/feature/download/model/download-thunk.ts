import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { getBlockState, ReportData } from '@/modules/entities/report';
import { setDownloadStatus, showDownloadNotice } from './download-slice';
import { logClient } from '@/modules/app/lib/helper/logClient';
import { sendDownloadingReport } from '@/modules/app/model/AppThunk';
import {
    getKpidReportsExcelData,
    getMergedReportsExcelData,
    labelExcelRows,
} from '../../merged-kpi-calling-report/lib/merge-reports.util';
import { selectIndicatorLabeler } from '../../portal-view/model/portal-view.selectors';
import { DownLoadKpiReportDto } from '@workspace/nest-kpi-report-sales-api';
import {
    EReportType,
    REPORT_TYPE_LABELS,
} from '../../report-widget-type/consts/report-type.consts';
import {
    achievementByUser,
    buildPlansExcelPayload,
    PLANS_BLOCK_ID,
    rowsWithAnyPlan,
} from '../../plans';
import { DownloadHelper } from '../lib/api/download-helper';
import {
    hasExcelPlanColumns,
    withExcelPlanColumns,
} from '../lib/excel-plan-columns.util';
import {
    selectExcelPlanColumnSpecs,
    selectExcelPlansContext,
} from './excel-plans';
import { prepareExcelPlans } from './excel-plans.thunk';
import { airtimeNotice, selectExcelAirtime } from './excel-airtime';
import { withExcelAirtimeColumn } from '../lib/excel-airtime-column.util';
import type { ExcelReportRequest } from './excel-report.types';
import { buildReportStructure } from '../lib/build-report-structure.util';
import { buildFinanceExcelPayload } from '../lib/finance-excel.util';
import { buildConversionResult } from '../../report-conversions/lib/conversion-calc.util';
import { getDatasetForScope } from '../../report-conversions/lib/conversion-dataset.util';
import {
    buildConversionsExcelDto,
    buildConversionsExcelSections,
    buildConversionSectionSources,
} from '../../report-conversions/lib/conversion-excel.util';
import { scopeForReportType } from '../../report-conversions/lib/conversion-catalog';

const downloadHelper = new DownloadHelper();

export enum EDownloadType {
    EXCEL = 'excel',
    PDF = 'pdf',
}
export interface IExcelReport {

    userName: string;
    kpi: {
        id?: string | number;
        action: string;
        count: number;

    }[];
}

export const getDownload =
    (type: EDownloadType, report: ReportData[]) =>
        async (dispatch: AppDispatch, getState: AppGetState) => {
            const isLoading = getState().download.isDownloading;
            if (isLoading) return;
            dispatch(setDownloadStatus({ status: true, type }));
            if (type === EDownloadType.PDF) {
                // const downloadPDF = () => {
                //
                //     if (typeof window === 'undefined') return;
                //
                //     const element = document.getElementById('report-container');
                //
                //     const html2pdf = require('html2pdf.js');
                //
                //     setTimeout(() => {
                //         html2pdf()
                //             .set({
                //                 margin: 0.5,
                //                 filename: 'kpi-report.pdf',
                //                 image: { type: 'jpeg', quality: 0.98 },
                //                 html2canvas: { scale: 2 },
                //                 jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' },
                //             })
                //             .from(element)
                //             .download();
                //     }, 1000);
                // }
                // downloadPDF()
            } else {
                const state = getState();
                const { selectedUsers, selectedActions } = state.mergedReport;
                // Свои названия показателей — только в выводе (заголовки
                // колонок, шаги конверсий); отбор колонок — по исходным.
                const labelOf = selectIndicatorLabeler(state);




                const callingsReport = getState().callingStatistics.items;


                const mergedReport = callingsReport && getMergedReportsExcelData(report, callingsReport, selectedUsers, selectedActions);
                const kpiReport = getKpidReportsExcelData(report);
                const widgetStyle = state.reportType.current;
                const isMerged = widgetStyle === EReportType.MERGED;

                // ЗЕРКАЛО UI: вкладка «Финансы» показывает только финансовые
                // блоки — Excel состоит из их листов (без kpi/конверсий/планов).
                if (widgetStyle === EReportType.FINANCE) {
                    const financeData = {
                        report: [],
                        type,
                        date: state.report.date,
                        finance: buildFinanceExcelPayload(state),
                    } as DownLoadKpiReportDto;
                    const financeBlob =
                        await downloadHelper.downloadExcel(financeData);
                    if (financeBlob instanceof Blob) {
                        const url = window.URL.createObjectURL(financeBlob);
                        const link = document.createElement('a');
                        link.href = url;
                        link.setAttribute('download', 'report.xlsx');
                        document.body.appendChild(link);
                        link.click();
                        link.remove();
                    }
                    dispatch(setDownloadStatus({ status: false, type }));
                    dispatch(sendDownloadingReport());
                    return;
                }

                const reportRows = (isMerged ? mergedReport : kpiReport) ?? [];
                // Разбивка по отделам/группам для листов excel (моно/мульти).
                const structure = buildReportStructure(
                    state.department.departments,
                    state.department.isMulti,
                    new Set(reportRows.map(row => Number(row.id))),
                );

                const date = state.report.date;

                // Лист «Конверсии»: и конфиг, и ДАТАСЕТ по одному scope
                // (видимого блока вкладки) — раньше датасет строился
                // isMerged?'merged':'kpi', рассинхронясь с конфигом на «Звонках».
                //
                // ЗЕРКАЛО UI: на вкладке «Все» блок конверсий не рендерится —
                // листа нет; скрыт тумблером блока — листа тоже нет.
                const conversionScope = scopeForReportType(widgetStyle);
                const conversionsBlockVisible =
                    widgetStyle !== EReportType.All &&
                    getBlockState(`conversions-widget-${conversionScope}`)
                        .isVisible;
                const tabConfig = state.conversions.widget[conversionScope];
                const conversionsDataset = getDatasetForScope(
                    conversionScope,
                    report,
                    callingsReport ?? [],
                    conversionScope === 'merged'
                        ? { selectedUsers, selectedActions }
                        : undefined,
                    labelOf,
                );
                const conversionsResult = buildConversionResult(
                    conversionsDataset,
                    tabConfig.codes,
                    tabConfig.method,
                );
                // Разбивка листа по отделам/группам — как на KPI-листах
                const conversionSections = buildConversionsExcelSections(
                    conversionsDataset,
                    tabConfig.codes,
                    tabConfig.method,
                    buildConversionSectionSources(
                        state.department.departments,
                        state.department.isMulti,
                    ),
                );
                const conversions =
                    conversionsBlockVisible && conversionsResult.stepDefs.length
                        ? buildConversionsExcelDto(
                              conversionsResult,
                              tabConfig.method,
                              conversionSections,
                              REPORT_TYPE_LABELS[widgetStyle],
                          )
                        : undefined;

                // ПЛАНЫ (зеркало UI): доступ PLANS_VIEW, настроенные показатели;
                // рядовой — только своя строка. При планах по дням сначала
                // ждём готовые планы выгружаемых сотрудников; не пришли —
                // файл без планов и уведомление после выгрузки.
                const planIds = reportRows.map(row => Number(row.id));
                const planTab = isMerged ? 'merged' : 'events';
                // Попадут ли планы в файл вообще: лист «Планы» (видимый
                // блок) или колонки планов таблицы. Нет — не ждём их.
                const wantsPlans =
                    getBlockState(PLANS_BLOCK_ID).isVisible ||
                    selectExcelPlanColumnSpecs(state, planTab, {
                        ...selectExcelPlansContext(
                            state,
                            report,
                            callingsReport ?? [],
                            planIds,
                        ),
                        plansUnknown: false,
                    }).length > 0;
                const { context: planContext, notice: plansNotice } =
                    await dispatch(
                        prepareExcelPlans(
                            report,
                            callingsReport ?? [],
                            planIds,
                            wantsPlans,
                        ),
                    );
                // Последние шаги строк: свои названия, эфирное время
                // объединённого отчёта, затем колонки планов (по флагу
                // таблицы в настройках портала; вкладка «Звонки» выгружает
                // таблицу событий — флаг «Все»/«События»).
                const labeledRows = labelExcelRows(reportRows, labelOf);
                const airtime = isMerged
                    ? selectExcelAirtime(getState())
                    : undefined;
                const excelRows = withExcelPlanColumns(
                    airtime
                        ? withExcelAirtimeColumn(labeledRows, airtime)
                        : labeledRows,
                    selectExcelPlanColumnSpecs(state, planTab, planContext),
                    achievementByUser(planContext.rows),
                    labelOf,
                );
                // Лист «Планы» — при видимом блоке «Планы» (его тумблер =
                // настройка «показать/скрыть» рядового). Строки «— план» под
                // сотрудниками — только если план не стоит колонками.
                // Планы по дням не загрузились — листа нет: «—» в файле
                // читался бы как «план не задан».
                let plans: DownLoadKpiReportDto['plans'];
                if (
                    planContext.canView &&
                    planContext.indicators.length &&
                    !planContext.plansUnknown &&
                    getBlockState(PLANS_BLOCK_ID).isVisible
                ) {
                    // Сотрудники без единого плана в лист «Планы» не попадают.
                    plans = (buildPlansExcelPayload(
                        planContext.indicators,
                        rowsWithAnyPlan(planContext.rows),
                        buildConversionSectionSources(
                            state.department.departments,
                            state.department.isMulti,
                        ),
                        !hasExcelPlanColumns(excelRows),
                    ) ?? undefined) as DownLoadKpiReportDto['plans'];
                }

                const data = {
                    report: excelRows,
                    type,
                    date,
                    structure,
                    conversions,
                    plans,
                } as ExcelReportRequest;






                const blob = await downloadHelper.downloadExcel(data);

                if (blob instanceof Blob) {
                    const url = window.URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.setAttribute('download', 'report.xlsx');
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    const notice = [plansNotice, airtimeNotice(airtime)]
                        .filter(text => text !== null)
                        .join('. ');
                    if (notice) dispatch(showDownloadNotice(notice));
                } else {
                    const app = getState().app;
                    const domain = app.domain;
                    const user = `${app.bitrix.user?.ID} ${app.bitrix.user?.NAME} ${app.bitrix.user?.LAST_NAME}`;
                    console.error('❌ Не blob:', blob);
                    logClient(
                        {
                            level: 'error',
                            context: 'download-thunk get download',
                            title: 'download report',
                            message:
                                'Ошибка скачивания отчета getDownload: ❌ Не blob',
                            domain,
                            userId: user,
                        },
                        {
                            blob,
                        },
                    );
                }
            }

            dispatch(setDownloadStatus({ status: false, type }));
            dispatch(sendDownloadingReport());
        };
