// /kpi-service/report — тот же отчёт KPI, что /report/kpi, как /report у kpi-sales.
// Битрикс открывает приложение POST-запросом на этот адрес, nginx отвечает 303 на
// него же (GET) — без этой страницы здесь был 404.
export { default } from './kpi/page';
