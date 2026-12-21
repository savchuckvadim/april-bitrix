'use client';

import { FC } from 'react';
import { Input } from '@workspace/ui/components/input';
import { Textarea } from '@workspace/ui/components/textarea';
import { DateTimePicker } from '@workspace/ui/components/date-time-picker';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    EV_REPORT_PROP,
    setAndSaveComment,
} from '@/modules/entities/EventReport';
import {
    EV_PLAN_PROP,
    changeWorkStatusFromDeadline,
    eventPlanActions,
} from '@/modules/entities/EventPlan';
import { fetchPlanDaySchedule } from '@/modules/entities/EventPlan/model/PlanScheduleThunk';
import { eventPostFailActions } from '@/modules/entities/EVPostFail';
import { ProspectScale } from '@/modules/entities/EventCompany';
import {
    COMMENT_MAX_LENGTH,
    PLAN_NAME_MAX_LENGTH,
} from '@/modules/processes/event/lib/text-limits';
import {
    selectRequiredLeadMarkIds,
    type PreflightItemKind,
} from '@/modules/processes/event/lib/send-preflight';
import { LeadMarksList } from '@/modules/features/LeadMarks';
import { LeadRequestNotCaSelect } from '@/modules/features/LeadRequestCard/ui/LeadRequestNotCaSelect';
import { ChecklistInlineCard } from '@/modules/features/CallChecklist/ui/ChecklistInlineCard';
import { PreflightPresentationReport } from '@/modules/features/AfterPresentation';
import { ClientTypeChip } from '@/modules/features/ClientType';
import { SaleSourceField } from '@/modules/features/SaleSource';
import { PlanTypeField } from './PlanTypeField';

/**
 * Родной контрол пункта окна «Осталось заполнить» — тот же, что в форме,
 * значение общее. Заполнил здесь — заполнено и в форме.
 */
export const PreflightItemControl: FC<{ kind: PreflightItemKind }> = ({
    kind,
}) => {
    const dispatch = useAppDispatch();
    const comment = useAppSelector(
        s => s.eventReport.report[EV_REPORT_PROP.COMMENT],
    );
    const planName = useAppSelector(s => s.eventPlan[EV_PLAN_PROP.NAME]);
    const planType = useAppSelector(s => s.eventPlan[EV_PLAN_PROP.TYPE]);
    const planDeadline = useAppSelector(s => s.eventPlan[EV_PLAN_PROP.DATE]);
    const daySchedule = useAppSelector(s => s.planSchedule.items);
    const postFailDate = useAppSelector(s => s.eventPostFail.postFailDate);
    // Ровно те лиды, что держат отправку (по настройкам портала). Строкой:
    // селектор собирает новый массив, и ссылка менялась бы каждый рендер.
    const leadIdsKey = useAppSelector(s =>
        selectRequiredLeadMarkIds(s).join(','),
    );
    const leadIds = leadIdsKey ? leadIdsKey.split(',').map(Number) : [];
    // Продажа: атрибуция «участвовал в продаже» вешается на сделку дела.
    const saleDealId = useAppSelector(s =>
        s.eventReport.report[EV_REPORT_PROP.WORK_STATUS].current.code ===
        'success'
            ? Number(s.app.bitrix.deal?.ID ?? 0) || null
            : null,
    );

    switch (kind) {
        case 'planType':
            return (
                <PlanTypeField
                    compact
                    items={planType.items}
                    value={
                        planType.current
                            ? String(planType.current.id)
                            : undefined
                    }
                    onChange={value =>
                        dispatch(
                            eventPlanActions.setPlanProp({
                                name: EV_PLAN_PROP.TYPE,
                                value,
                            }),
                        )
                    }
                />
            );
        case 'planName':
            return (
                <Input
                    value={planName}
                    placeholder="О чём договорились"
                    maxLength={PLAN_NAME_MAX_LENGTH}
                    onChange={e =>
                        dispatch(
                            eventPlanActions.setPlanProp({
                                name: EV_PLAN_PROP.NAME,
                                value: e.target.value,
                            }),
                        )
                    }
                />
            );
        case 'comment':
            return (
                <Textarea
                    value={comment}
                    rows={4}
                    placeholder="Как прошёл разговор?"
                    maxLength={COMMENT_MAX_LENGTH}
                    onChange={e => dispatch(setAndSaveComment(e.target.value))}
                />
            );
        case 'planDeadline':
            // Тот же контрол, что в колонке плана: значение общее. Колонка
            // окна узкая — дата и время рядом, только если ей хватает
            // ширины (запрос по колонке окна, как в колонке плана).
            return (
                <DateTimePicker
                    className="grid-cols-1 @[17rem]:grid-cols-2"
                    value={planDeadline ?? ''}
                    onChange={value => {
                        dispatch(
                            eventPlanActions.setPlanProp({
                                name: EV_PLAN_PROP.DATE,
                                value,
                            }),
                        );
                        dispatch(changeWorkStatusFromDeadline());
                    }}
                    existingEvents={daySchedule}
                    onDateCommit={date => dispatch(fetchPlanDaySchedule(date))}
                />
            );
        case 'postFailDate':
            return (
                <Input
                    type="date"
                    value={postFailDate}
                    onChange={e => {
                        dispatch(
                            eventPostFailActions.setPostFailDate({
                                date: e.target.value,
                            }),
                        );
                        dispatch(
                            eventPostFailActions.setIsChanged({
                                status: true,
                            }),
                        );
                    }}
                />
            );
        case 'notCaType':
            return <LeadRequestNotCaSelect />;
        case 'planChecklist':
            // Родные контролы: те же карточки, что в колонках — и плана,
            // и отчёта. Отправку блокируют ОБЕ колонки, поэтому здесь обе;
            // в окне — только вопросы, не закрытые при его открытии (и не
            // закрытые сейчас). Карточка без таких вопросов не рисуется.
            return (
                <>
                    <ChecklistInlineCard preflight />
                    <ChecklistInlineCard place="report" preflight />
                </>
            );
        case 'presentationReport':
            // Те же контролы, что в форме на месте комментария, — только
            // пункты, пустые в момент открытия окна; значения общие.
            return <PreflightPresentationReport />;
        case 'leadMarks':
            return <LeadMarksList leadIds={leadIds} saleDealId={saleDealId} />;
        case 'clientType':
            // Тот же выбор, что чип в шапке: пишет тип в компанию и
            // открытую сделку сразу, значение общее с шапкой.
            return <ClientTypeChip />;
        case 'saleSource':
            // Те же чипы, что в пульте и в окне быстрого итога: отметки
            // общие, отметил здесь — отмечено и в форме.
            return <SaleSourceField />;
        case 'companyColor':
            // В окне места хватает: шкала во всю ширину и подпись
            // «Сейчас: X → Y» — видно и что стоит, и что даст клик.
            return <ProspectScale block />;
        case 'blocked':
            return null;
    }
};
