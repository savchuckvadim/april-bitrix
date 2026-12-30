export enum EnumTelegramApp {
    KPI_SALES = 'kpi_sales',
    KONSTRUKTOR = 'konstruktor',
}
export interface ITelegramBotDto {
    text: string;
    domain: string;
    userId: string;
}
