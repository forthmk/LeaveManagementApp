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
      { path: 'dashboard',        component: Dashboard },
      { path: 'employee',         component: Employee },
      { path: 'fileLeave',        component: FileLeave },
      { path: 'leaveBalances',    component: Balances },
      { path: 'leaveTypes',       component: LeaveType },
      { path: 'allRequests',      component: AllRequests },
      { path: 'myRequests',       component: MyRequest },
      { path: 'pendingApprovals', component: Pending },
      { path: 'reports',          component: Reports },

      {path: 'holidays',          component: HolidaysComponent}
    ]
  }
];