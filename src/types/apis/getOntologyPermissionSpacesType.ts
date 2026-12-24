/** 可管理空间筛选条件。 */
export interface GetOntologyPermissionSpacesParams {
  /** 0 为空间，1 为主题，省略时查询全部类型。 */
  type?: 0 | 1;
  displayName?: string;
}

/** 可管理空间列表项。 */
export interface GetOntologyPermissionSpaceItem {
  spaceId: number;
  displayName: string;
  apiName: string;
  description?: string;
  iconUrl?: string;
  type?: number;
  creatorUsername?: string;
  createTime?: string;
  updateTime?: string;
}

/** 可管理空间列表响应数据。 */
export type GetOntologyPermissionSpacesData = GetOntologyPermissionSpaceItem[];
