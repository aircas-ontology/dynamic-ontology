import { onScopeDispose, ref } from "vue";
import { getOntologyAdminOntologyLogsInterface, getOntologySpaceListInterface } from "@/apis";
import type { OntologyLog } from "@/types";

/** 系统日志列表查询状态。 */
export type SystemLogListStatus = "loading" | "success" | "empty" | "error";

/** 系统日志空间下拉选项。 */
export interface SystemLogSpaceOption {
  spaceId: number;
  displayName: string;
}

/** 系统日志查询条件。 */
export interface SystemLogSearchFilters {
  username?: string;
  status?: string;
  spaceId?: number | "";
  startTime?: string;
  endTime?: string;
}

const DEFAULT_PAGE_NUM = 1;
const DEFAULT_PAGE_SIZE = 20;

/**
 * @description 维护系统日志分页查询状态，支持用户名、状态、空间和时间筛选，并忽略过期响应。
 * @returns 系统日志列表状态与查询操作。
 */
export function useSystemLog() {
  const records = ref<OntologyLog[]>([]);
  const total = ref(0);
  const pageNum = ref(DEFAULT_PAGE_NUM);
  const pageSize = ref(DEFAULT_PAGE_SIZE);
  const username = ref("");
  const status = ref("");
  const spaceId = ref<number | undefined>(undefined);
  const startTime = ref("");
  const endTime = ref("");
  const listStatus = ref<SystemLogListStatus>("loading");
  const listError = ref("");
  const searchError = ref("");
  const spaceOptions = ref<SystemLogSpaceOption[]>([]);
  const spaceListStatus = ref<SystemLogListStatus>("loading");
  const spaceListError = ref("");
  let disposed = false;
  let listRequestId = 0;
  let spaceRequestId = 0;
  let listPending: Promise<void> | null = null;
  let pendingKey = "";

  onScopeDispose(() => {
    disposed = true;
  });

  /**
   * @description 组装当前已生效的日志查询参数，空条件不传。
   * @returns 日志分页查询参数。
   */
  function buildSystemLogQueryParams() {
    return {
      pageNum: pageNum.value,
      pageSize: pageSize.value,
      ...(username.value ? { username: username.value } : {}),
      ...(status.value ? { status: status.value } : {}),
      ...(spaceId.value !== undefined ? { spaceId: spaceId.value } : {}),
      ...(startTime.value ? { startTime: startTime.value } : {}),
      ...(endTime.value ? { endTime: endTime.value } : {}),
    };
  }

  /**
   * @description 按当前筛选条件和分页加载系统日志。
   * @param force 是否替换正在进行的旧查询。
   * @returns 当前查询处理结束。
   */
  async function loadSystemLogs(force = false): Promise<void> {
    const params = buildSystemLogQueryParams();
    const requestKey = JSON.stringify(params);
    if (!force && listPending && pendingKey === requestKey) return listPending;

    const requestId = ++listRequestId;
    pendingKey = requestKey;
    listStatus.value = "loading";
    listError.value = "";

    listPending = (async () => {
      try {
        const response = await getOntologyAdminOntologyLogsInterface(params);
        if (disposed || requestId !== listRequestId) return;
        records.value = response.data.records ?? [];
        total.value = response.data.total ?? 0;
        listStatus.value = records.value.length > 0 ? "success" : "empty";
      } catch (cause: unknown) {
        if (disposed || requestId !== listRequestId) return;
        records.value = [];
        total.value = 0;
        listStatus.value = "error";
        listError.value = cause instanceof Error ? cause.message : "系统日志加载失败";
      } finally {
        if (requestId === listRequestId) {
          listPending = null;
          pendingKey = "";
        }
      }
    })();

    return listPending;
  }

  /**
   * @description 加载系统日志空间下拉选项；失败时不影响日志列表查询。
   * @returns 空间选项加载结束。
   */
  async function loadSystemLogSpaces(): Promise<void> {
    const requestId = ++spaceRequestId;
    spaceListStatus.value = "loading";
    spaceListError.value = "";
    try {
      const response = await getOntologySpaceListInterface({ type: 2 });
      if (disposed || requestId !== spaceRequestId) return;
      const spaces = Array.isArray(response.data) ? response.data : [];
      spaceOptions.value = spaces
        .filter((space) => Number.isFinite(space.spaceId) && typeof space.displayName === "string")
        .map((space) => ({ spaceId: space.spaceId, displayName: space.displayName }));
      spaceListStatus.value = spaceOptions.value.length > 0 ? "success" : "empty";
    } catch (cause: unknown) {
      if (disposed || requestId !== spaceRequestId) return;
      spaceOptions.value = [];
      spaceListStatus.value = "error";
      spaceListError.value = cause instanceof Error ? cause.message : "空间列表加载失败";
    }
  }

  /**
   * @description 按筛选条件重新查询系统日志，并回到第一页。
   * @param filters 用户名、状态、空间和时间条件。
   * @returns 当前查询处理结束。
   */
  async function searchSystemLogs(filters: SystemLogSearchFilters = {}): Promise<void> {
    const nextUsername = (filters.username ?? "").trim();
    const nextStatus = (filters.status ?? "").trim();
    const nextStartTime = (filters.startTime ?? "").trim();
    const nextEndTime = (filters.endTime ?? "").trim();
    const nextSpaceId = typeof filters.spaceId === "number" && Number.isFinite(filters.spaceId) ? filters.spaceId : undefined;

    if (nextStartTime && nextEndTime && nextStartTime > nextEndTime) {
      searchError.value = "开始时间不能晚于结束时间";
      return;
    }

    searchError.value = "";
    username.value = nextUsername;
    status.value = nextStatus;
    spaceId.value = nextSpaceId;
    startTime.value = nextStartTime;
    endTime.value = nextEndTime;
    pageNum.value = DEFAULT_PAGE_NUM;
    await loadSystemLogs(true);
  }

  /**
   * @description 切换系统日志页码并重新查询。
   * @param nextPage 目标页码。
   * @returns 当前查询处理结束。
   */
  async function changeSystemLogPage(nextPage: number): Promise<void> {
    pageNum.value = nextPage;
    await loadSystemLogs(true);
  }

  /**
   * @description 切换每页条数后回到第一页并重新查询。
   * @param nextPageSize 每页条数。
   * @returns 当前查询处理结束。
   */
  async function changeSystemLogPageSize(nextPageSize: number): Promise<void> {
    pageSize.value = nextPageSize;
    pageNum.value = DEFAULT_PAGE_NUM;
    await loadSystemLogs(true);
  }

  return {
    records,
    total,
    pageNum,
    pageSize,
    username,
    status,
    spaceId,
    startTime,
    endTime,
    listStatus,
    listError,
    searchError,
    spaceOptions,
    spaceListStatus,
    spaceListError,
    loadSystemLogs,
    loadSystemLogSpaces,
    searchSystemLogs,
    changeSystemLogPage,
    changeSystemLogPageSize,
  };
}
