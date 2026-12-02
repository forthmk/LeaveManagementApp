import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map, shareReplay, tap } from 'rxjs/operators';

const API = 'http://localhost:5000/api/permission';

// Keys match tbl_Module.module_Key in the database.
export type ModuleKey =
  | 'teamCalendar' | 'leaveBalances' | 'myRequests' | 'allRequests' | 'reports'
  | 'employees' | 'leaveTypes' | 'holidays' | 'users';

export type PermissionAction =
  | 'Access' | 'View' | 'Add' | 'Edit' | 'Delete' | 'Approve' | 'Reject' | 'Export' | 'Cancel';

export interface ModulePermission {
  module_Key: string;
  can_Access: boolean;
  can_View: boolean;
  can_Add: boolean;
  can_Edit: boolean;
  can_Delete: boolean;
  can_Approve: boolean;
  can_Reject: boolean;
  can_Export: boolean;
  can_Cancel: boolean;
}

export interface ModuleInfo {
  module_Id: number;
  module_Key: string;
  module_Name: string;
  module_Description?: string;
  module_Actions: string;
  module_RequiresApprover: boolean;
  module_SortOrder: number;
  actions: string[];
}

export interface MyPermissions {
  employee_Id: number;
  isAdmin: boolean;
  isApprover: boolean;
  isCustom: boolean;
  permissions: ModulePermission[];
}

export interface UserListItem {
  employee_Id: number;
  employee_FullName: string;
  employee_Code: string;
  employee_Department: string;
  employee_Role: string;
  isAdmin: boolean;
  isApprover: boolean;
  employee_UserName: string;
  employee_Status: string;
  createdAt?: string;
  hasCustomPermissions: boolean;
}

export interface UserPermissions {
  employee_Id: number;
  employee_FullName: string;
  employee_Role: string;
  isAdmin: boolean;
  isApprover: boolean;
  isCustom: boolean;
  isEditable: boolean;
  permissions: ModulePermission[];
}

interface ApiResponse<T> { success: boolean; message?: string; data: T; }

// Sidebar order: the first page a user may open is where they land after login.
const ROUTE_ORDER: { module: ModuleKey; route: string }[] = [
  { module: 'teamCalendar',  route: '/dashboard' },
  { module: 'myRequests',    route: '/myRequests' },
  { module: 'leaveBalances', route: '/leaveBalances' },
  { module: 'allRequests',   route: '/allRequests' },
  { module: 'reports',       route: '/reports' },
  { module: 'employees',     route: '/employee' },
  { module: 'leaveTypes',    route: '/leaveTypes' },
  { module: 'holidays',      route: '/holidays' },
  { module: 'users',         route: '/users' },
];

export function actionField(action: string): keyof ModulePermission {
  return ('can_' + action) as keyof ModulePermission;
}

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly state = signal<MyPermissions | null>(null);
  private loading$: Observable<MyPermissions | null> | null = null;

  /** Current user's permissions (null until loaded). Templates can read this signal. */
  readonly current = this.state.asReadonly();
  readonly isAdmin = computed(() => this.state()?.isAdmin ?? false);

  constructor(private http: HttpClient) {}

  /** Loads the logged-in user's permissions once and reuses them. */
  load(force = false): Observable<MyPermissions | null> {
    if (!force && this.state()) return of(this.state());
    if (!force && this.loading$) return this.loading$;
    this.loading$ = this.http.get<ApiResponse<MyPermissions>>(`${API}/my`).pipe(
      map(res => res.data),
      tap(data => this.state.set(data)),
      catchError(() => { this.state.set(null); return of(null); }),
      tap(() => (this.loading$ = null)),
      shareReplay(1)
    );
    return this.loading$;
  }

  /** Call on login/logout so the next user does not see old permissions. */
  clear(): void {
    this.state.set(null);
    this.loading$ = null;
  }

  /** True if the current user may do `action` in `module`. */
  can(module: ModuleKey, action: PermissionAction = 'View'): boolean {
    const p = this.state()?.permissions.find(x => x.module_Key === module);
    if (!p || !p.can_Access) return false;
    if (action === 'Access') return true;
    return !!p[actionField(action)];
  }

  /** First page this user is allowed to open. */
  firstAllowedRoute(): string {
    return ROUTE_ORDER.find(r => this.can(r.module))?.route ?? '/login';
  }

  // ── Users page / Grant Permission dialog ─────────────────────────
  getModules(): Observable<ModuleInfo[]> {
    return this.http.get<ApiResponse<ModuleInfo[]>>(`${API}/modules`).pipe(map(r => r.data ?? []));
  }

  getUsers(): Observable<UserListItem[]> {
    return this.http.get<ApiResponse<UserListItem[]>>(`${API}/users`).pipe(map(r => r.data ?? []));
  }

  getUserPermissions(employeeId: number): Observable<UserPermissions> {
    return this.http.get<ApiResponse<UserPermissions>>(`${API}/user/${employeeId}`).pipe(map(r => r.data));
  }

  saveUserPermissions(employeeId: number, permissions: ModulePermission[]): Observable<ApiResponse<null>> {
    return this.http.put<ApiResponse<null>>(`${API}/user/${employeeId}`, { permissions });
  }

  resetUserPermissions(employeeId: number): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${API}/user/${employeeId}`);
  }
}
