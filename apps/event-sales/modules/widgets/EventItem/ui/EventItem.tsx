'use client';

import { FC } from 'react';
import dynamic from 'next/dynamic';
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@workspace/ui/components/tabs';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { useUiDensity } from '@/modules/app/lib/hooks/use-ui-density';
import { EV_REPORT_PROP } from '@/modules/entities/EventReport';
import {
    getEventTypeAttr,
    planCodeToEventType,
} from '@/modules/entities/EventTask/lib/event-type-token';
import { EV_PLAN_PROP } from '@/modules/entities/EventPlan';
import { DEPARTAMENT_STATE_PROP } from '@/modules/features/Departament/type/department-type';
import { getIsLeadContext } from '@/modules/app/lib/utills/app-state-util';
import { LazySection } from '@/modules/shared/LazySection';
// Прямой путь: тексты блока без его слайса и панели.
import { CLIENT_WORK_TEXT } from '@/modules/features/ClientWork/lib/client-work-text';
import { ActionPromptCard } from '@/modules/features/ActionPrompts';
import { SendPreflightDialog } from './plan/SendPreflightDialog';
import { getItemVisibility } from '../lib/item-visibility';
import { ReportColumn } from './report/ReportColumn';
import { PlanColumn } from './plan/PlanColumn';
import { ItemActions } from './plan/ItemActions';
import { HistoryTab } from './history/HistoryTab';

// Записи звонков — тяжёлая секция (плееры), доезжает лениво (правило lazy).
const RecordsList = dynamic(
    () => import('@/modules/entities/EventCallingRecord/ui/RecordsList'),
    { ssr: false },
);

// Лента дублей тянет за собой модалку деталей — грузим лениво, форму отчёта
// она задерживать не должна.
const DuplicatesPanel = dynamic(
    () =>
        import(
            '@/modules/features/Duplicates/ui/DuplicatesPanel/DuplicatesPanel'
        ).then(module => module.DuplicatesPanel),
    { ssr: false },
);

// «Открытые сделки по клиенту» — сделки той же компании, которые «Пересечения» не
// показывают; открывается по требованию и сам говорит, если сделка одна.
const ClientWorkPanel = dynamic(
    () =>
        import(
            '@/modules/features/ClientWork/ui/ClientWorkPanel/ClientWorkPanel'
        ).then(module => module.ClientWorkPanel),
    { ssr: false },
);

// «Все контакты» свёрнуты по умолчанию и грузят связи по раскрытию —
// самой карточке в бандле формы тоже делать нечего.
const ContactsHubCard = dynamic(
    () =>
        import('@/modules/features/ContactsHub/ui/ContactsHubCard').then(
            module => module.ContactsHubCard,
        ),
    { ssr: false },
);

// Звонки по решению: панель молчит у клиентов без ссылок op_zprs, поэтому
// без loading-скелетона — не мигать пустышкой там, где ничего не появится.
const ZprCallsPanel = dynamic(
    () =>
        import('@/modules/entities/ZprCalls/ui/ZprCallsPanel').then(
            module => module.ZprCallsPanel,
        ),
    { ssr: false },
);

// Карточка заявки/лида: видна только при лиде в контексте, форму отчёта
// не задерживает — лениво, как и дубли.
// Экран подтверждения заявки: перекрывает всё, поэтому монтируется рядом с
// остальными модалками карточки.
const LeadConfirmGate = dynamic(
    () =>
        import('@/modules/features/LeadRequestCard/ui/LeadConfirmGate').then(
            module => module.LeadConfirmGate,
        ),
    { ssr: false },
);

// Модалка «презентация связана с заявкой?» — обязательный шаг отправки
// при факте презентации; открывается редко, поэтому лениво.
const PresentationLeadLinkDialog = dynamic(
    () =>
        import(
            '@/modules/features/PresentationLeadLink/ui/PresentationLeadLinkDialog'
        ),
    { ssr: false },
);

// «Забрать работу коллег себе?» — шаг отправки при перехвате клиента;
// открывается редко, поэтому лениво.
const ClientTakeoverDialog = dynamic(
    () => import('@/modules/features/ClientTakeover/ui/ClientTakeoverDialog'),
    { ssr: false },
);

// Стадийный чек-лист («Клиент на решении», «Продажа») — шаг отправки,
// включается настройками портала; открывается редко, поэтому лениво.
const CallChecklistDialog = dynamic(
    () =>
        import('@/modules/features/CallChecklist/ui/CallChecklistDialog').then(
            module => module.CallChecklistDialog,
        ),
    { ssr: false },
);

/**
 * Форма отчёта по событию.
 *
 * Своей шапки у формы нет: контекст клиента, предупреждения и строка текущего
 * дела живут в общей шапке приложения над роут-слотом. Здесь — две колонки:
 * слева отчёт с большим комментарием, справа узкая колонка плана.
 *
 * Цвет: контейнер несёт data-event-type отчётного события, колонка плана —
 * СВОЙ, планируемого. Отчитываемся об одном, назначаем другое — и это видно.
 */
export const EventItem: FC = () => {
    const menuType = useAppSelector(s => s.eventItemMenu.type);
    const workStatus = useAppSelector(
        s => s.eventReport.report[EV_REPORT_PROP.WORK_STATUS].current,
    );
    const currentTask = useAppSelector(s => s.eventTask.current);
    const planType = useAppSelector(
        s => s.eventPlan[EV_PLAN_PROP.TYPE].current,
    );
    const config = useAppSelector(s => s.app.config);
    const { isWideDisplay } = useUiDensity();
    const departmentMode = useAppSelector(
        s => s.department[DEPARTAMENT_STATE_PROP.MODE].current,
    );
    const isLeadContext = useAppSelector(getIsLeadContext);
    // «Открытые сделки по клиенту» уместны только там, где есть сделка.
    const hasDeal = useAppSelector(s => Boolean(s.app.bitrix.deal?.ID));

    const visibility = getItemVisibility({
        menuType,
        workStatusCode: workStatus.code,
        config,
        departmentMode: departmentMode?.code ?? 'sales',
        isLeadContext,
    });

    // Текущий тип: отчитываемся по задаче — её тип; планируем — тип плана.
    const eventTypeAttr = currentTask
        ? getEventTypeAttr(currentTask.eventType)
        : planCodeToEventType(planType?.code);
    const planTypeAttr = planCodeToEventType(planType?.code);

    return (
        <div
            data-event-type={eventTypeAttr}
            className="flex h-full min-h-0 flex-col bg-background"
        >
            <Tabs
                defaultValue="report"
                className="flex min-h-0 flex-1 flex-col"
            >
                {/* TODO посмотреть без них и решить осталть или нет */}
                {/* Пока что протестим ui без этих вкладок в элементе  - очень много на себя берут */}
                {/* <TabsList className="mx-3 mt-2 self-start">
                    <TabsTrigger value="report">Отчёт</TabsTrigger>
                    <TabsTrigger value="history">История</TabsTrigger>
                </TabsList> */}

                <TabsContent
                    value="report"
                    className="min-h-0 flex-1 overflow-y-auto p-3"
                >
                    {/*
                     * 26rem, а не 22: в план входят дата и время, и на узкой
                     * колонке они не вставали в две колонки даже при обычном
                     * --app-scale (контейнерный запрос @[17rem] в PlanColumn).
                     */}
                    <div
                        data-card-stack
                        className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_30rem] lg:items-stretch"
                    >
                        <ReportColumn
                            visibility={visibility}
                            records={
                                config.withRecords ? <RecordsList /> : undefined
                            }
                        />
                        <div
                            data-card-stack
                            className="flex flex-col gap-3 lg:sticky lg:top-0"
                        >
                            <PlanColumn
                                withPlan={visibility.plan}
                                planTypeAttr={planTypeAttr}
                            />
                            <div className="hidden lg:block">
                                <ItemActions variant="column" />
                            </div>
                            {/* Заявка переехала в панель инструментов пульта:
                                иконка появляется только когда заявка есть, а
                                карточка открывается окном — там ей хватает
                                ширины на поля, историю и кнопки. */}
                            {/* В компактных встройках всё «под Планом»
                                скрыто (todo2508 №6, критерий — плейсмент):
                                эти данные доступны через модалку «Поля
                                сущности» и вкладки списка. */}
                            {/* PurchaseSignalsCard из-под плана УБРАНА
                                (решение владельца 31.08): даты покупки и
                                конкуренты — поля КЛИЕНТА, их место в модалке
                                «Поля сущности» (по сделке + по сущности) и во
                                вкладках списка, а не в планировании события. */}
                            {/* Пересечения и открытые сделки клиента — ПО
                                ТРЕБОВАНИЮ (облегчённый режим, 05.10.2026):
                                до клика блок не смонтирован и ничего не
                                запрашивает. Раньше оба грузились на каждое
                                открытие дела — десяток запросов сервера в
                                Битрикс на каждый звонок. ЗПР молчит сам у
                                клиентов без ссылок, «Все контакты» грузят
                                связи по раскрытию — им обёртка не нужна. */}
                            {isWideDisplay && (
                                <div
                                    data-card-stack
                                    className="flex flex-col gap-3"
                                >
                                    <LazySection
                                        id="item:duplicates"
                                        title="Возможные пересечения"
                                        hint="Не ведёт ли клиента кто-то ещё"
                                    >
                                        <DuplicatesPanel />
                                    </LazySection>
                                    {hasDeal && (
                                        <LazySection
                                            id="item:client-work"
                                            title={CLIENT_WORK_TEXT.title}
                                            hint={CLIENT_WORK_TEXT.hint}
                                        >
                                            <ClientWorkPanel />
                                        </LazySection>
                                    )}
                                    <ZprCallsPanel />
                                    <ContactsHubCard />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Колонки схлопнулись — кнопки уехали бы в конец страницы,
                        поэтому ниже lg они живут нижней панелью. */}
                    <div className="lg:hidden -mx-3 -mb-3 mt-3">
                        <ItemActions variant="bar" />
                    </div>
                </TabsContent>

                <TabsContent
                    value="history"
                    className="min-h-0 flex-1 overflow-y-auto p-3"
                >
                    <HistoryTab />
                </TabsContent>
            </Tabs>

            <LeadConfirmGate />
            <SendPreflightDialog />
            <ActionPromptCard />
            <CallChecklistDialog />
            <PresentationLeadLinkDialog />
            <ClientTakeoverDialog />
        </div>
    );
};

export default EventItem;
