import type { AxiosResponse } from "axios";

import type {
  ApiResponse,
  BuildOntologyAssetData,
  BuildOntologyAssetParams,
  CreateOntologyObjectData,
  CreateOntologyObjectParams,
  DeleteOntologyObjectData,
  DeleteOntologyObjectParams,
  ExportOntologyFile,
  ExportOntologyParams,
  ImportOntologiesData,
  ImportOntologiesParams,
  GetOntologyMetaStatisticData,
  GetOntologyMetaStatisticParams,
  GetOntologyObjectByCategoryIdData,
  GetOntologyObjectByCategoryIdParams,
  UpdateOntologyObjectData,
  UpdateOntologyObjectParams,
} from "@/types";
import { msPerDay } from "@/utils/constants";
import { request, requestFull, RequestError } from "@/utils/request";

/**
 * @description POST `/ontology/meta/build_object` 从资产数据创建对象及其属性。
 * @param params 空间、对象信息和已配置的属性及元数据。
 * @returns 标准响应，data 包含新建对象的唯一标识。
 */
export function postBuildOntologyAssetInterface(params: BuildOntologyAssetParams): Promise<ApiResponse<BuildOntologyAssetData>> {
  return request<BuildOntologyAssetData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/meta/build_object",
    method: "post",
    data: params,
  });
}

/**
 * @description 根据对象唯一标识删除对象。
 *
 * 请求方式：DELETE `/ontology/meta/{ontologyIdentifier}`
 *
 * @param params 删除对象参数。
 * @param params.ontologyIdentifier 对象唯一标识。
 * @returns 标准 API 响应，data 未定义具体业务字段。
 */
export function deleteOntologyObjectInterface(params: DeleteOntologyObjectParams): Promise<ApiResponse<DeleteOntologyObjectData>> {
  return request<DeleteOntologyObjectData>({
    url: `${DOMAIN_CONFIG.ONTOLOGYMANAGE_URL}/ontology/meta/${encodeURIComponent(params.ontologyIdentifier)}`,
    method: "delete",
  });
}

/**
 * @description 统计对象关联的实例、属性、关系和行为数量。
 *
 * 请求方式：GET `/ontology/meta/statistic`
 *
 * @param params 查询参数。
 * @param params.uniqueIdentifier 对象唯一标识，必填。
 * @returns 标准 API 响应，data 为对象资源统计对象。
 */
export function getOntologyMetaStatisticInterface(params: GetOntologyMetaStatisticParams): Promise<ApiResponse<GetOntologyMetaStatisticData>> {
  return request<GetOntologyMetaStatisticData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/meta/statistic",
    method: "get",
    params,
  });
}

/**
 * @description 读取导出响应头中的字符串值。
 * @param headers axios 响应头。
 * @param name 响应头名称。
 * @returns 字符串头值；缺失或不是字符串时返回空字符串。
 */
function readOntologyExportResponseHeader(headers: AxiosResponse["headers"], name: string): string {
  const raw = headers[name];
  return typeof raw === "string" ? raw : "";
}

/** @description 从导出接口的 Blob 响应中提取后端提示信息。 @param blob 接口返回内容。 @returns 后端响应对象及提示信息。 */
async function readOntologyExportBlobResponse(blob: Blob): Promise<{ code?: number; success?: boolean; message: string }> {
  try {
    const payload: unknown = JSON.parse(await blob.text());
    if (typeof payload !== "object" || payload === null) return { message: "" };
    const record = payload as Record<string, unknown>;
    return {
      code: typeof record.code === "number" ? record.code : undefined,
      success: typeof record.success === "boolean" ? record.success : undefined,
      message: typeof record.message === "string" ? record.message.trim() : "",
    };
  } catch {
    return { message: "" };
  }
}

/**
 * @description 按指定格式导出一个或多个对象。SCHEMA 表示仅结构，INSTANCE 表示含实例数据。
 *
 * 请求方式：GET `/ontology/meta/export`
 *
 * 在线文档未声明 JSON 响应体，成功结果按文件字节返回。
 * @param params 查询参数。
 * @param params.uniqueIdentifier 对象唯一标识，多个用英文逗号分隔。
 * @param params.format 文件格式，JSON 或 OWL（RDF/XML）。
 * @param params.exportType 导出类型，必填。SCHEMA 表示仅结构，INSTANCE 表示含实例数据。
 * @returns 文件内容和用于命名的响应头。
 */
export async function getExportOntologyInterface(params: ExportOntologyParams): Promise<ExportOntologyFile> {
  const response = await requestFull<Blob>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/meta/export",
    method: "get",
    params,
    responseType: "blob",
    timeout: msPerDay,
  });
  if (!(response.data instanceof Blob)) {
    throw new RequestError("导出失败，请重试。");
  }
  if (!response.headers["content-disposition"] && response.headers["content-type"]?.includes("application/json")) {
    const result = await readOntologyExportBlobResponse(response.data);
    if (result.success === false || (result.code !== undefined && result.code !== 200)) {
      throw new RequestError(result.message || "导出失败，请重试。");
    }
  }
  return {
    blob: response.data,
    contentDisposition: readOntologyExportResponseHeader(response.headers, "content-disposition"),
    contentType: readOntologyExportResponseHeader(response.headers, "content-type"),
  };
}

/**
 * @description 根据分类查询对象列表；不传分类 id 时查询全部对象。
 *
 * 请求方式：GET `/meta/category`
 *
 * @param params 可选的分类查询参数。
 * @param params.categoryId 分类 id，不传时查询全部对象。
 * @returns 标准 API 响应，data 为对象元数据列表。
 */
export function getOntologyObjectByCategoryIdInterface(params?: GetOntologyObjectByCategoryIdParams): Promise<ApiResponse<GetOntologyObjectByCategoryIdData>> {
  return request<GetOntologyObjectByCategoryIdData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/meta/category",
    method: "get",
    params,
  });
}

/**
 * @description 修改对象元数据。
 *
 * 请求方式：PUT `/ontology/meta`
 *
 * @param params 修改对象参数。
 * @param params.ontologyIdentifier 对象 id。
 * @param params.displayName 对象名称。
 * @param params.groupIds 对象分组 id 列表。
 * @param params.apiName 对象 API 名称；未关联数据源时可选修改。
 * @param params.icon 对象图标。
 * @param params.description 对象描述。
 * @param params.categoryId 对象分类 id。
 * @returns 标准 API 响应。
 */
export function updateOntologyObjectInterface(params: UpdateOntologyObjectParams): Promise<ApiResponse<UpdateOntologyObjectData>> {
  return request<UpdateOntologyObjectData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/meta",
    method: "put",
    data: params,
  });
}

/**
 * @description 通过导入文件批量创建对象。
 *
 * 请求方式：POST `/ontology/meta/import`
 *
 * @param params 请求参数。
 * @param params.file 导入文件，必填。
 * @param params.spaceId 目标对象空间 id，必填。
 * @returns 标准 API 响应，data 未声明具体业务字段。
 */
export function postImportOntologiesInterface(params: ImportOntologiesParams): Promise<ApiResponse<ImportOntologiesData>> {
  const formData = new FormData();
  formData.append("file", params.file);
  formData.append("spaceId", String(params.spaceId));
  return request<ImportOntologiesData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/meta/import",
    method: "post",
    data: formData,
    headers: { "Content-Type": "multipart/form-data" },
    timeout: msPerDay,
  });
}

/**
 * @description 创建对象。
 *
 * 请求方式：POST `/ontology/meta`
 *
 * @param params 创建对象参数。
 * @param params.spaceId 当前对象空间 id。
 * @param params.displayName 对象显示名称。
 * @param params.apiName 对象 API 名称。
 * @param params.iconUrl 对象图标地址。
 * @param params.description 对象描述。
 * @param params.parentOntologyUniqueIdentifier 继承的对象唯一标识。
 * @param params.categoryId 对象所属分类 id。
 * @param params.groupIds 对象分组 id 列表。
 * @returns 标准 API 响应，data 为新创建的对象标识。
 */
export function createOntologyObjectInterface(params: CreateOntologyObjectParams): Promise<ApiResponse<CreateOntologyObjectData>> {
  return request<CreateOntologyObjectData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/meta",
    method: "post",
    data: params,
  });
}
