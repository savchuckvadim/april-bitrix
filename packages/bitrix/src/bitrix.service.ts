import { BitrixBaseApi } from './core/base/bitrix-base-api';
import type { BitrixInitOptions } from './core/dto/bx-init-options';
// import { BitrixApiFactoryService } from './core/queue/bitrix-api.factory.service';
import {
    BxCompanyService,
    BxContactBatchService,
    BxContactService,
    BxDealService,
    BxProductRowBatchService,
    BxProductRowService,
    BxCategoryService,
    BxStatusService,
    BxItemService,
    BxItemBatchService,
    BxTimelineService,
    BxTimelineBatchService,

} from './domain/crm/';

import { BxDealBatchService, BxCompanyBatchService } from './domain/crm/';
import { ServiceClonerFactory } from './domain/service-clone.factory';
import { BxProductBatchService, BxProductService } from './domain/catalog';
import { BxListBatchService, BxListService } from './domain/list';
import {
    BxUserFieldConfigBatchService,
    BxUserFieldConfigService,
} from './domain/userfieldconfig';
import { BxSmartTypeService } from './domain/crm/smart-type/services/bx-smart-type.service';
import { BxRpaItemService } from './domain/rpa/item/services/bx-rpa-item.service';
import { BxRpaItemBatchService } from './domain/rpa/item/services/bx-rpa-item.batch.service';
import { BxRpaStageService } from './domain/rpa/stage/services/bx-rpa-stage.service';
import { BxFileService } from './domain/file/bx-file.service';
import { BxUserService } from './domain/user';
import { IBXUser } from './domain/interfaces/bitrix.interface';
import { ActivityService } from './domain/activity/services/bx-activity.service';
import { BxActivityBatchService } from './domain/activity/services/bx-activity.batch.service';
import { BxActivityConfigurableService } from './domain/activity-configurable/services/bx-activity-configurable.service';
import { BxActivityConfigurableBatchService } from './domain/activity-configurable/services/bx-activity-configurable.batch.service';
import { BxLeadBatchService, BxLeadService } from './domain/crm/lead';
import {
    BxListItemBatchService,
    BxListItemService,
} from './domain/list-item';
import { BxTasksService } from './domain/tasks/bx-tasks.service';
import { BxTasksBatchService } from './domain/tasks/bx-tasks.batch.service';
import {
    BxChecklistItemService,
    BxChecklistItemBatchService,
} from './domain/tasks/checklist-item';
import { BxImNotifyService } from './domain/im';

// @Injectable()
export class BitrixService {
    constructor() { }

    private cloner: ServiceClonerFactory = new ServiceClonerFactory();
    public api!: BitrixBaseApi;
    public activity!: ActivityService;
    public activityConfigurable!: BxActivityConfigurableService;
    public deal!: BxDealService;
    public lead!: BxLeadService;
    public company!: BxCompanyService;
    public productRow!: BxProductRowService;
    public contact!: BxContactService;
    public category!: BxCategoryService;
    public status!: BxStatusService;
    public user!: BxUserService;
    public item!: BxItemService;
    public timeline!: BxTimelineService;
    public list!: BxListService;
    public listItem!: BxListItemService;
    public task!: BxTasksService;
    public checklistItem!: BxChecklistItemService;
    public imNotify!: BxImNotifyService;
    public product!: BxProductService;
    public userFieldConfig!: BxUserFieldConfigService;
    public smartType!: BxSmartTypeService;
    public rpaItem!: BxRpaItemService;
    public rpaStage!: BxRpaStageService;
    public file!: BxFileService;

    public batch = {
        activity: null as unknown as BxActivityBatchService,
        activityConfigurable: null as unknown as BxActivityConfigurableBatchService,
        deal: null as unknown as BxDealBatchService,
        lead: null as unknown as BxLeadBatchService,
        company: null as unknown as BxCompanyBatchService,
        productRow: null as unknown as BxProductRowBatchService,
        contact: null as unknown as BxContactBatchService,
        item: null as unknown as BxItemBatchService,
        timeline: null as unknown as BxTimelineBatchService,
        list: null as unknown as BxListBatchService,
        listItem: null as unknown as BxListItemBatchService,
        task: null as unknown as BxTasksBatchService,
        checklistItem: null as unknown as BxChecklistItemBatchService,
        product: null as unknown as BxProductBatchService,
        userFieldConfig: null as unknown as BxUserFieldConfigBatchService,
        rpaItem: null as unknown as BxRpaItemBatchService,
    };

    public async init(
        domain: string,
        user: IBXUser,
        options?: BitrixInitOptions,
    ) {
        // this.cloner = new ServiceClonerFactory();
        this.api = new BitrixBaseApi({
            sendMessageAdminError: (message: string) => Promise.resolve(),
        });

        await this.api.init(domain, user, options);
        this.initActivity();
        this.initActivityConfigurable();
        this.initDeal();
        this.initLead();
        this.initCompany();
        this.initProductRow();
        this.initContact();
        this.initCategory();
        this.initStatus();
        this.initItem();
        this.initTimeline();
        this.initList();
        this.initListItem();
        this.initTask();
        this.initChecklistItem();
        this.initImNotify();
        this.initProduct();
        this.initUserFieldConfig();
        this.initSmartType();
        this.initRpaItem();
        this.initRpaStage();
        this.initFile();
    }

    private initActivity() {
        this.activity = this.cloner.clone(ActivityService, this.api);
        this.batch.activity = this.cloner.clone(BxActivityBatchService, this.api);
    }
    private initActivityConfigurable() {
        this.activityConfigurable = this.cloner.clone(BxActivityConfigurableService, this.api);
        this.batch.activityConfigurable = this.cloner.clone(BxActivityConfigurableBatchService, this.api);
    }

    private initDeal() {
        this.deal = this.cloner.clone(BxDealService, this.api);
        this.batch.deal = this.cloner.clone(BxDealBatchService, this.api);
    }

    private initLead() {
        this.lead = this.cloner.clone(BxLeadService, this.api);
        this.batch.lead = this.cloner.clone(BxLeadBatchService, this.api);
    }

    private initCompany() {
        this.company = this.cloner.clone(BxCompanyService, this.api);
        this.batch.company = this.cloner.clone(BxCompanyBatchService, this.api);
    }
    private initProductRow() {
        this.productRow = this.cloner.clone(BxProductRowService, this.api);
        this.batch.productRow = this.cloner.clone(
            BxProductRowBatchService,
            this.api,
        );
    }
    private initContact() {
        this.contact = this.cloner.clone(BxContactService, this.api);
        this.batch.contact = this.cloner.clone(BxContactBatchService, this.api);
    }
    private initCategory() {
        this.category = this.cloner.clone(BxCategoryService, this.api);
    }
    private initStatus() {
        this.status = this.cloner.clone(BxStatusService, this.api);
        this.user = this.cloner.clone(BxUserService, this.api);
    }
    private initItem() {
        this.item = this.cloner.clone(BxItemService, this.api);
        this.batch.item = this.cloner.clone(BxItemBatchService, this.api);
    }
    private initTimeline() {
        this.timeline = this.cloner.clone(BxTimelineService, this.api);
        this.batch.timeline = this.cloner.clone(
            BxTimelineBatchService,
            this.api,
        );
    }
    private initList() {
        this.list = this.cloner.clone(BxListService, this.api);
        this.batch.list = this.cloner.clone(BxListBatchService, this.api);
    }
    private initListItem() {
        this.listItem = this.cloner.clone(BxListItemService, this.api);
        this.batch.listItem = this.cloner.clone(
            BxListItemBatchService,
            this.api,
        );
    }
    private initTask() {
        this.task = this.cloner.clone(BxTasksService, this.api);
        this.batch.task = this.cloner.clone(BxTasksBatchService, this.api);
    }
    private initChecklistItem() {
        this.checklistItem = this.cloner.clone(BxChecklistItemService, this.api);
        this.batch.checklistItem = this.cloner.clone(
            BxChecklistItemBatchService,
            this.api,
        );
    }
    private initImNotify() {
        // batch-варианта нет сознательно: уведомления шлются штучно.
        this.imNotify = this.cloner.clone(BxImNotifyService, this.api);
    }
    private initProduct() {
        this.product = this.cloner.clone(BxProductService, this.api);
        this.batch.product = this.cloner.clone(BxProductBatchService, this.api);
    }
    private initUserFieldConfig() {
        this.userFieldConfig = this.cloner.clone(
            BxUserFieldConfigService,
            this.api,
        );
        this.batch.userFieldConfig = this.cloner.clone(
            BxUserFieldConfigBatchService,
            this.api,
        );
    }
    private initSmartType() {
        this.smartType = this.cloner.clone(BxSmartTypeService, this.api);
    }
    private initRpaItem() {
        this.rpaItem = this.cloner.clone(BxRpaItemService, this.api);
        this.batch.rpaItem = this.cloner.clone(BxRpaItemBatchService, this.api);
    }
    private initRpaStage() {
        this.rpaStage = this.cloner.clone(BxRpaStageService, this.api);
    }
    private initFile() {
        this.file = this.cloner.clone(BxFileService, this.api);
    }
}
