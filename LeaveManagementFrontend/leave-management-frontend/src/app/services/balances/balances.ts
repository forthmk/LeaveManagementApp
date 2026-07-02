import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface LeaveBalanceModel {
  leaveBalance_Id?:          number;
  employee_Id:               number;
  leaveCategory_Id:          number;
  leaveCategory_Name?:       string;
  leaveCategory_Code?:       string;
  leaveBalance_Year:         number;
  leaveBalance_TotalCredits: number;
  leaveBalance_UsedDays:     number;
  leaveBalance_Remaining?:   number;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class BalancesService {

  private apiUrl = 'http://localhost:5000/api/leaveBalance';
  private options = { withCredentials: true };

  constructor(private http: HttpClient) {}

  // GET /api/leaveBalance/getByEmployee/{employeeId}
  getByEmployee(employeeId: number): Observable<LeaveBalanceModel[]> {
    return this.http
      .get<ApiResponse<LeaveBalanceModel[]>>(
        `${this.apiUrl}/getByEmployee/${employeeId}`, this.options)
      .pipe(map(res => res.data ?? []));
  }

  // GET /api/leaveBalance/getAll
  getAll(): Observable<LeaveBalanceModel[]> {
    return this.http
      .get<ApiResponse<LeaveBalanceModel[]>>(
        `${this.apiUrl}/getAll`, this.options)
      .pipe(map(res => res.data ?? []));
  }

  // GET /api/leaveBalance/getByEmployeeAndCategory/{employeeId}/{categoryId}/{year} ✅ added
  getByEmployeeAndCategory(
    employeeId: number,
    categoryId: number,
    year: number
  ): Observable<LeaveBalanceModel> {
    return this.http
      .get<ApiResponse<LeaveBalanceModel>>(
        `${this.apiUrl}/getByEmployeeAndCategory/${employeeId}/${categoryId}/${year}`,
        this.options
      )
      .pipe(map(res => res.data));
  }

  // POST /api/leaveBalance/create
  create(balance: {
    employee_Id: number;
    leaveCategory_Id: number;
    leaveBalance_Year: number;
    leaveBalance_TotalCredits: number;
  }): Observable<LeaveBalanceModel> {
    return this.http
      .post<ApiResponse<LeaveBalanceModel>>(
        `${this.apiUrl}/create`, balance, this.options)
      .pipe(map(res => res.data));
  }

  // POST /api/leaveBalance/deduct ✅ added
  deduct(
    employeeId: number,
    categoryId: number,
    year: number,
    days: number
  ): Observable<LeaveBalanceModel> {
    return this.http
      .post<ApiResponse<LeaveBalanceModel>>(
        `${this.apiUrl}/deduct`,
        { employee_Id: employeeId, leaveCategory_Id: categoryId, year, days },
        this.options
      )
      .pipe(map(res => res.data));
  }
}