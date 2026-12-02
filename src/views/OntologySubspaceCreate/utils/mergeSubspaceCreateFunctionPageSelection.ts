/**
 * @description 合并当前页勾选与跨页已选函数 api，保留不在当前页的已选项。
 * @param selectedFunctionApis 当前全部已选 api。
 * @param pageFunctionApis 当前页行对应的 api。
 * @param pageSelectedFunctionApis 当前页表格勾选的 api。
 * @returns 合并去重后的已选 api。
 */
export function mergeSubspaceCreateFunctionPageSelection(
  selectedFunctionApis: string[],
  pageFunctionApis: string[],
  pageSelectedFunctionApis: string[],
): string[] {
  const pageApiSet = new Set(pageFunctionApis.map((api) => api.trim()).filter(Boolean));
  const kept = selectedFunctionApis.map((api) => api.trim()).filter((api) => api && !pageApiSet.has(api));
  const selected = pageSelectedFunctionApis.map((api) => api.trim()).filter(Boolean);
  return [...new Set([...kept, ...selected])];
}
