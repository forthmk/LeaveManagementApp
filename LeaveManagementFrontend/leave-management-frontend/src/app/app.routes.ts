import { Routes } from '@angular/router';
import { Dashboard }      from './component/dashboard/dashboard';
import { Employee }       from './component/employee/employee';
import { LoginComponent } from './component/login/login';
import { FileLeave }      from './component/file-leave/file-leave';
import { Balances }       from './component/balances/balances';
import { LeaveType }      from './component/leave-type/leave-type';
import { AllRequests } from './component/all-request/all-request';
import { MyRequest }      from './component/my-request/my-request';
import { Pending }        from './component/approval/approval';  // ← approval folder
import { Reports }        from './component/reports/reports';

import {HolidaysComponent} from './component/holidays/holidays'
import { UsersComponent } from './component/users/users';
import { permissionGuard } from './services/permission/permission.guard';

import { Auth }        from './services/auth/auth';
import { Navigation }  from './layout/navigation/navigation';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: Navigation,
    canActivate: [Auth],
    children: [
      // Each page is only reachable with the matching permission (see Users page)
      { path: 'dashboard',        component: Dashboard,         canActivate: [permissionGuard], data: { module: 'teamCalendar' } },
      { path: 'employee',         component: Employee,          canActivate: [permissionGuard], data: { module: 'employees' } },
      { path: 'fileLeave',        component: FileLeave,         canActivate: [permissionGuard], data: { module: 'myRequests', action: 'Add' } },
      { path: 'leaveBalances',    component: Balances,          canActivate: [permissionGuard], data: { module: 'leaveBalances' } },
      { path: 'leaveTypes',       component: LeaveType,         canActivate: [permissionGuard], data: { module: 'leaveTypes' } },
      { path: 'allRequests',      component: AllRequests,       canActivate: [permissionGuard], data: { module: 'allRequests' } },
      { path: 'myRequests',       component: MyRequest,         canActivate: [permissionGuard], data: { module: 'myRequests' } },
      { path: 'pendingApprovals', component: Pending,           canActivate: [permissionGuard], data: { module: 'allRequests' } },
      { path: 'reports',          component: Reports,           canActivate: [permissionGuard], data: { module: 'reports' } },
      { path: 'holidays',         component: HolidaysComponent, canActivate: [permissionGuard], data: { module: 'holidays' } },
      { path: 'users',            component: UsersComponent,    canActivate: [permissionGuard], data: { module: 'users' } },
    ]
  }
];
