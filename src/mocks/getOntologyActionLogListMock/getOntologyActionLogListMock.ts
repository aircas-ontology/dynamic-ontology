import type { ApiResponse, GetOntologyActionLogListData } from "@/types";

/** 按行为分页查询执行日志成功响应样例（与 actionLogApi 文档一致）。 */
export const getOntologyActionLogListMock: ApiResponse<GetOntologyActionLogListData> = {
  code: 0,
  message: "",
  success: true,
  data: {
    records: [
      {
        id: 0,
        actionHandleType: "TASK",
        actionHandleId: 0,
        schedulingName: "",
        taskStatus: "PENDING",
        msg: "",
        executeResult: "",
        requestParam: "",
        triggerTime: "2024-01-01T00:00:00Z",
        executeStartTime: "2024-01-01T00:00:00Z",
        completeTime: "2024-01-01T00:00:00Z",
        executorIp: "",
        executorHost: "",
      },
    ],
    total: 0,
    size: 0,
    current: 0,
    pages: 0,
  },
};
