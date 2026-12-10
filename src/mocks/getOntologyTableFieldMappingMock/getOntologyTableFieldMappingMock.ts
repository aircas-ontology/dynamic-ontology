import type { ApiResponse, GetOntologyTableFieldMappingData } from "@/types";

/** 查询主子表字段映射成功响应样例。 */
export const getOntologyTableFieldMappingMock: ApiResponse<GetOntologyTableFieldMappingData> = {
  code: 200,
  message: "SUCCESS",
  success: true,
  data: [
    {
      id: 1,
      sourceTableName: "person_main",
      sourceColumnName: "person_id",
      targetTableName: "orders",
      targetColumnName: "person_id",
      createTime: "2026-12-10T03:00:00.000Z",
    },
  ],
};
