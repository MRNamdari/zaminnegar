export interface DashboardTableQuery {
  page: number;
  limit: number;
  search: string;
}

export interface DashboardTableProps<TPermission>
  extends DashboardTableQuery {
  permission: TPermission;
}
