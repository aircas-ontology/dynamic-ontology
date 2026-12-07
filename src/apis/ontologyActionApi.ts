import type {
  ApiResponse,
  GetBehaviorSchedulingResultData,
  GetBehaviorSchedulingResultParams,
  ChangeBehaviorSchedulingStatusParams,
  UpdateBehaviorSchedulingParams,
  DeleteBehaviorSchedulingParams,
  GetBehaviorSchedulingDetailData,
  GetBehaviorSchedulingDetailParams,
  CreateBehaviorScheduleParams,
  CreateOntologyActionData,
  CreateOntologyActionParams,
  DeleteOntologyActionData,
  DeleteOntologyActionParams,
  EditOntologyActionData,
  EditOntologyActionParams,
  GetOntologyActionInfoData,
  GetOntologyActionInfoParams,
  GetOntologyActionLogListData,
  GetOntologyActionLogListParams,
  GetOntologyActionSelectableData,
  GetOntologyActionSelectableParams,
  GetOntologyActionTreesReferencingData,
  GetOntologyActionTreesReferencingParams,
  ListBehaviorSchedulingData,
  ListBehaviorSchedulingParams,
  ListOntologyActionData,
  ListOntologyActionParams,
  PostOntologyActionBasicFunctionCommonPropertiesData,
  PostOntologyActionBasicFunctionCommonPropertiesParams,
  PublishOntologyActionData,
  PublishOntologyActionParams,
  TestOntologyActionData,
  TestOntologyActionParams,
  UnpublishOntologyActionData,
  UnpublishOntologyActionParams,
} from "@/types";
import { request } from "@/utils/request";

/** @description 查询行为调度最新执行结果。GET `/ontology/action/scheduling/result`。 @param params 调度id、type(TASK/RULE)及分页，默认第1页10条。 @returns 标准分页结果，包含records、total、size、current。 */
export function getBehaviorSchedulingResultInterface(params: GetBehaviorSchedulingResultParams): Promise<ApiResponse<GetBehaviorSchedulingResultData>> {
  return request<GetBehaviorSchedulingResultData>({ url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/scheduling/result", method: "get", params });
}

/** @description 启用行为调度。POST `/ontology/action/scheduling/start/{type}/{id}`，无body/query。 @param params 路径参数type(TASK/RULE)与id。 @returns 标准响应，data未定义，使用code/message判定结果。 */
export function postStartBehaviorSchedulingInterface(params: ChangeBehaviorSchedulingStatusParams): Promise<ApiResponse<unknown>> {
  return request<unknown>({ url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + `/ontology/action/scheduling/start/${params.type}/${params.id}`, method: "post" });
}

/** @description 停用行为调度。POST `/ontology/action/scheduling/stop/{type}/{id}`，无body/query。 @param params 路径参数type(TASK/RULE)与id。 @returns 标准响应，data未定义，使用code/message判定结果。 */
export function postStopBehaviorSchedulingInterface(params: ChangeBehaviorSchedulingStatusParams): Promise<ApiResponse<unknown>> {
  return request<unknown>({ url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + `/ontology/action/scheduling/stop/${params.type}/${params.id}`, method: "post" });
}

/** @description 编辑周期或规则行为调度。PUT `/ontology/action/scheduling`。 @param params 包含id、spaceId及按type区分的task或rule完整参数。 @returns 标准响应，使用code/message判断结果，data未定义。 */
export function putUpdateBehaviorSchedulingInterface(params: UpdateBehaviorSchedulingParams): Promise<ApiResponse<unknown>> {
  return request<unknown>({ url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/scheduling", method: "put", data: params });
}

/** @description 删除行为调度。DELETE `/ontology/action/scheduling/{type}/{id}`。 @param params 路径参数type（TASK/RULE）与调度id。 @returns 标准响应，使用code与message判断结果，data未定义。 */
export function deleteBehaviorSchedulingInterface(params: DeleteBehaviorSchedulingParams): Promise<ApiResponse<unknown>> {
  return request<unknown>({ url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + `/ontology/action/scheduling/${params.type}/${params.id}`, method: "delete" });
}

/** @description 查询行为调度详情。GET `/ontology/action/scheduling/detail`。 @param params 调度 id 和类型。 @returns 调度详情。 */
export function getBehaviorSchedulingDetailInterface(params: GetBehaviorSchedulingDetailParams): Promise<ApiResponse<GetBehaviorSchedulingDetailData>> {
  return request<GetBehaviorSchedulingDetailData>({ url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/scheduling/detail", method: "get", params });
}

/**
 * @description 分页查询行为调度列表。GET `/ontology/action/scheduling/list`。
 * @param params 分页查询参数及对象空间 id。
 * @returns 标准响应，data 包含调度 records、total、size、current，不包含执行配置详情。
 */
export function getListBehaviorSchedulingInterface(params: ListBehaviorSchedulingParams): Promise<ApiResponse<ListBehaviorSchedulingData>> {
  return request<ListBehaviorSchedulingData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/scheduling/list",
    method: "get",
    params,
  });
}

/**
 * @description 使用统一对象管理服务保存周期行为调度。
 * 请求方式：POST `/ontology/action/scheduling`。
 * @param params 已校验的调度创建参数，task.entityJson 为完整行为参数 JSON 字符串。
 * @returns 标准响应；保存结果 data 尚未约定，调用方使用 code、success 和 message。
 */
export function postCreateBehaviorScheduleInterface(params: CreateBehaviorScheduleParams): Promise<ApiResponse<unknown>> {
  return request<unknown>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/scheduling",
    method: "post",
    data: params,
  });
}

/**
 * @description 测试本体行为定义是否可用；草稿行为可测，会真实落库。
 *
 * 请求方式：POST `/ontology/action/test`
 *
 * @param params 测试请求体。
 * @param params.ontologySpaceId 对象空间 id。
 * @param params.actionApi 行为 api。
 * @param params.entityPrimaryKey 行为挂载侧实体主键。
 * @param params.dataPrimaryKey 分组表行主键；属性值修改/删除时使用。
 * @param params.linkEntityPrimaryKey 关系对端实体主键；实例关系行为时使用。
 * @param params.params 外部输入参数取值。
 * @returns 标准 API 响应；data 为测试结果或 null。
 */
export function postTestOntologyActionInterface(params: TestOntologyActionParams): Promise<ApiResponse<TestOntologyActionData>> {
  return request<TestOntologyActionData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/test",
    method: "post",
    data: params,
  });
}

/**
 * @description 删除本体行为。
 *
 * 请求方式：DELETE `/ontology/action`
 *
 * @param params 删除行为查询参数。
 * @param params.ontologySpaceId 本体空间 id。
 * @param params.actionApi 行为 api。
 * @returns 标准 API 响应，成功时 data 为 null。
 */
export function deleteOntologyActionInterface(params: DeleteOntologyActionParams): Promise<ApiResponse<DeleteOntologyActionData>> {
  return request<DeleteOntologyActionData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action",
    method: "delete",
    params,
  });
}

/**
 * @description 查询基础函数所选对象的公共字段；单对象传一个 id 时返回该对象全部可用字段。
 *
 * 请求方式：POST `/ontology/action/basic-function/common-properties`
 *
 * @param params 请求体。
 * @param params.ontologySpaceId 对象空间 id；可选，传入时校验对象属于该空间。
 * @param params.ontologyIdentifiers 对象唯一标识列表，至少一个。
 * @returns 标准 API 响应，data 含公共 properties 及对象名称。
 */
export function postOntologyActionBasicFunctionCommonPropertiesInterface(
  params: PostOntologyActionBasicFunctionCommonPropertiesParams,
): Promise<ApiResponse<PostOntologyActionBasicFunctionCommonPropertiesData>> {
  return request<PostOntologyActionBasicFunctionCommonPropertiesData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/basic-function/common-properties",
    method: "post",
    data: params,
  });
}

/**
 * @description 创建本体行为。
 *
 * 请求方式：POST `/ontology/action`
 *
 * @param params 创建行为请求体。
 * @returns 标准 API 响应，成功时 data 为 null。
 */
export function postCreateOntologyActionInterface(params: CreateOntologyActionParams): Promise<ApiResponse<CreateOntologyActionData>> {
  return request<CreateOntologyActionData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action",
    method: "post",
    data: params,
  });
}

/**
 * @description 查询本体行为详情。
 *
 * 请求方式：GET `/ontology/action`
 *
 * @param params 查询参数，含 actionApi、ontologySpaceId。
 * @returns 标准 API 响应，data 为行为详情。
 */
export function getOntologyActionInfoInterface(params: GetOntologyActionInfoParams): Promise<ApiResponse<GetOntologyActionInfoData>> {
  return request<GetOntologyActionInfoData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action",
    method: "get",
    params,
  });
}

/**
 * @description 编辑本体行为；body 与创建一致，靠 actionApi 定位。
 *
 * 请求方式：PUT `/ontology/action`
 *
 * @param params 编辑行为请求体。
 * @returns 标准 API 响应，成功时 data 为 null。
 */
export function putEditOntologyActionInterface(params: EditOntologyActionParams): Promise<ApiResponse<EditOntologyActionData>> {
  return request<EditOntologyActionData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action",
    method: "put",
    data: params,
  });
}

/**
 * @description 分页查询本体行为列表。
 *
 * 请求方式：GET `/ontology/action/list`
 *
 * @param params 查询参数。
 * @returns 标准 API 响应，data 为分页行为列表。
 */
export function getListOntologyActionInterface(params: ListOntologyActionParams): Promise<ApiResponse<ListOntologyActionData>> {
  return request<ListOntologyActionData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/list",
    method: "get",
    params,
  });
}

/**
 * @description 按行为分页查询执行日志。
 *
 * 请求方式：GET `/ontology/action/log/list`
 *
 * @param params 查询参数。
 * @param params.ontologySpaceId 对象空间 id，必填。
 * @param params.actionApi 行为 api，必填。
 * @param params.type 执行来源，可选。
 * @param params.taskStatus 执行状态，可选。
 * @param params.beginTime 触发时间起点，可选。
 * @param params.endTime 触发时间终点，可选。
 * @param params.pageNum 页码，可选，默认 1。
 * @param params.pageSize 每页条数，可选，默认 10。
 * @returns 标准 API 响应，data 为分页执行日志。
 */
export function getOntologyActionLogListInterface(params: GetOntologyActionLogListParams): Promise<ApiResponse<GetOntologyActionLogListData>> {
  return request<GetOntologyActionLogListData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/log/list",
    method: "get",
    params,
  });
}

/**
 * @description 主题新建：按属性、关系、对象和函数查询已发布行为（同编号去重）。
 *
 * 请求方式：POST `/ontology/action/selectable`（参数走 JSON 请求体）。
 *
 * @param params 查询参数。
 * @param params.ontologySpaceId 对象空间 id，必填。
 * @param params.ontologyIdentifiers 对象编号，可选。
 * @param params.functionApis 函数 api，可选。
 * @param params.propertyIdentifiers 属性编号，可选。
 * @param params.linkIdentifiers 关系编号，可选。
 * @returns 标准 API 响应，data 为已发布行为列表。
 */
export function getOntologyActionSelectableInterface(params: GetOntologyActionSelectableParams): Promise<ApiResponse<GetOntologyActionSelectableData>> {
  const ontologyIdentifiers = normalizeSelectableIdList(params.ontologyIdentifiers);
  const functionApis = normalizeSelectableIdList(params.functionApis);
  const propertyIdentifiers = normalizeSelectableIdList(params.propertyIdentifiers);
  const linkIdentifiers = normalizeSelectableIdList(params.linkIdentifiers);
  return request<GetOntologyActionSelectableData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/selectable",
    method: "post",
    data: {
      ontologySpaceId: params.ontologySpaceId,
      ...(ontologyIdentifiers.length ? { ontologyIdentifiers } : {}),
      ...(functionApis.length ? { functionApis } : {}),
      ...(propertyIdentifiers.length ? { propertyIdentifiers } : {}),
      ...(linkIdentifiers.length ? { linkIdentifiers } : {}),
    },
  });
}

/**
 * @description 反查询引用了给定行为的行为树（主题创建用：按已选行为带出依赖它的树）。
 *
 * 请求方式：POST `/ontology/action/trees/referencing`（参数走 query）。
 *
 * @param params 查询参数。
 * @param params.ontologySpaceId 对象空间 id，必填。
 * @param params.actionIds 行为 id，可选。
 * @param params.actionApis 行为 api，可选。
 * @returns 标准 API 响应，data 为命中的行为树列表。
 */
export function getOntologyActionTreesReferencingInterface(
  params: GetOntologyActionTreesReferencingParams,
): Promise<ApiResponse<GetOntologyActionTreesReferencingData>> {
  const actionApis = normalizeSelectableQueryList(params.actionApis);
  const actionIds = normalizeSelectableQueryList(
    Array.isArray(params.actionIds)
      ? params.actionIds.map((item) => String(item))
      : params.actionIds === undefined || params.actionIds === null
        ? undefined
        : String(params.actionIds),
  );
  return request<GetOntologyActionTreesReferencingData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/trees/referencing",
    method: "post",
    params: {
      ontologySpaceId: params.ontologySpaceId,
      ...(actionIds ? { actionIds } : {}),
      ...(actionApis ? { actionApis } : {}),
    },
  });
}

/**
 * @description 将可选已发布行为的数组或字符串参数归一为去重后的编号数组。
 * @param value 原始参数值。
 * @returns 非空编号数组；无有效项时返回空数组。
 */
function normalizeSelectableIdList(value: string | string[] | undefined): string[] {
  const items = (Array.isArray(value) ? value : value ? [value] : [])
    .flatMap((item) => item.split(","))
    .map((item) => item.trim())
    .filter(Boolean);
  return [...new Set(items)];
}

/**
 * @description 将可选已发布行为的数组或字符串 query 归一为逗号分隔字符串。
 * @param value 原始 query 值。
 * @returns 非空逗号分隔字符串；无有效项时返回 undefined。
 */
function normalizeSelectableQueryList(value: string | string[] | undefined): string | undefined {
  const items = (Array.isArray(value) ? value : value ? [value] : [])
    .flatMap((item) => item.split(","))
    .map((item) => item.trim())
    .filter(Boolean);
  if (!items.length) return undefined;
  return [...new Set(items)].join(",");
}

/**
 * @description 发布本体行为。
 *
 * 请求方式：PUT `/ontology/action/publish`
 *
 * @param params 发布行为查询参数。
 * @param params.ontologySpaceId 本体空间 id。
 * @param params.actionApi 行为 api。
 * @returns 标准 API 响应；成功时 data 为空数组。
 */
export function putPublishOntologyActionInterface(params: PublishOntologyActionParams): Promise<ApiResponse<PublishOntologyActionData>> {
  return request<PublishOntologyActionData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/publish",
    method: "put",
    params,
  });
}

/**
 * @description 撤销发布本体行为。
 *
 * 请求方式：PUT `/ontology/action/unpublish`
 *
 * @param params 撤销发布查询参数。
 * @param params.ontologySpaceId 本体空间 id。
 * @param params.actionApi 行为 api。
 * @returns 标准 API 响应；成功时 data 为空数组。
 */
export function putUnpublishOntologyActionInterface(params: UnpublishOntologyActionParams): Promise<ApiResponse<UnpublishOntologyActionData>> {
  return request<UnpublishOntologyActionData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/unpublish",
    method: "put",
    params,
  });
}
