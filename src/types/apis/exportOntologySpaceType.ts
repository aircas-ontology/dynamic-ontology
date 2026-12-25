/** 对象空间导出类型。SCHEMA 表示仅结构，INSTANCE 表示含实例数据。 */
export type OntologySpaceExportType = "SCHEMA" | "INSTANCE";
export type OntologySpaceExportFormat = "JSON" | "OWL";

/** 导出对象空间的查询参数。 */
export interface ExportOntologySpaceParams {
  /** 对象空间 id，必填。 */
  spaceId: number;
  /** 导出类型，必填。SCHEMA 表示仅结构，INSTANCE 表示含实例数据。 */
  exportType: OntologySpaceExportType;
  format: OntologySpaceExportFormat;
}

/** 导出接口的文件响应。在线文档未声明 JSON 结构，成功结果按文件字节读取。 */
export interface ExportOntologySpaceFile {
  /** 响应体文件内容。 */
  blob: Blob;
  /** Content-Disposition 原文；响应头缺失时为空字符串。 */
  contentDisposition: string;
  /** Content-Type 原文；响应头缺失时为空字符串。 */
  contentType: string;
}
