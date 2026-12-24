export interface LoginParams {
  username: string;
  password: string;
}

export interface LoginData {
  picture?: string | null;
  role?: string;
  spacePermissions?: { spaceId: number; role?: string; permissions?: string[] }[];
  [key: string]: unknown;
}
