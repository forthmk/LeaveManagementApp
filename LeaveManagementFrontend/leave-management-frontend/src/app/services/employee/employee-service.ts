import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface EmployeeModel {
  employee_Id?:         number;
  employee_FullName?:   string;
  employee_Code?:       string;
  employee_Department?: string;
  employee_DateOfBirth?: string;
  employee_JoiningDate?: string;
  employee_Role?:       string;
  isAdmin?:             boolean;
  isApprover?:          boolean;
  employee_UserName?:   string;
  employee_Password?:   string;
  employee_Status?:     string;
  createdAt?:           string;
}

export interface SessionModel {
  employee_Id:         string;
  employee_UserName:   string;
  employee_Role:       string;
  employee_Code:       string;
  employee_Department: string;
  name:                string;
  role:                string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  isDuplicate?: boolean;
}


@Injectable({ providedIn: 'root' })
export class EmployeeService {

  

  private baseUrl = 'http://localhost:5000/api/employee';
  private options = { withCredentials: true };

  constructor(private http: HttpClient) {}

  // ── CREATE ───────────────────────────────────────────────────────
  createEmployee(employee: EmployeeModel): Observable<EmployeeModel> {
    return this.http
      .post<ApiResponse<EmployeeModel>>(`${this.baseUrl}/create`, employee, this.options)
      .pipe(map(res => res.data!));
  }

  // ── LOGIN ────────────────────────────────────────────────────────
  login(userName: string, password: string): Observable<EmployeeModel> {
    return this.http
      .post<ApiResponse<EmployeeModel>>(
        `${this.baseUrl}/login`,
        { UserName: userName, Password: password },
        this.options
      )
      .pipe(map(res => res.data!));
  }

  // ── LOGOUT ───────────────────────────────────────────────────────
  logout(): Observable<ApiResponse<null>> {
    return this.http.post<ApiResponse<null>>(`${this.baseUrl}/logout`, {}, this.options);
  }

  // ── SESSION CHECK ────────────────────────────────────────────────
  checkSession(): Observable<SessionModel> {
    return this.http.get<any>(`${this.baseUrl}/session`, this.options).pipe(
      map(res => ({
        employee_Id:         String(res.employee_Id ?? res.data?.employee_Id ?? ''),
        employee_UserName:   res.name ?? res.employee_UserName ?? '',
        employee_Role:       res.role ?? res.employee_Role ?? '',
        employee_Code:       res.employee_Code ?? '',
        employee_Department: res.employee_Department ?? '',
        name:                res.name ?? '',
        role:                res.role ?? ''
      }))
    );
  }

  // ── UPDATE ───────────────────────────────────────────────────────
  updateEmployee(employee: EmployeeModel): Observable<EmployeeModel> {
    return this.http
      .put<ApiResponse<EmployeeModel>>(`${this.baseUrl}/update`, employee, this.options)
      .pipe(map(res => res.data!));
  }

  // ── GET ALL ──────────────────────────────────────────────────────
  getEmployees(): Observable<EmployeeModel[]> {
    return this.http
      .get<ApiResponse<EmployeeModel[]>>(`${this.baseUrl}/getAll`, this.options)
      .pipe(map(res => res.data ?? []));
  }

  // ── GET BY ID ────────────────────────────────────────────────────
  getEmployeeById(id: number): Observable<EmployeeModel> {
    return this.http
      .get<ApiResponse<EmployeeModel>>(`${this.baseUrl}/getById/${id}`, this.options)
      .pipe(map(res => res.data!));
  }

  // ── DEACTIVATE ───────────────────────────────────────────────────
  deactivateEmployee(id: number): Observable<EmployeeModel> {
    return this.http
      .patch<ApiResponse<EmployeeModel>>(`${this.baseUrl}/deactivate/${id}`, {}, this.options)
      .pipe(map(res => res.data!));
  }

  // ── GET NEXT CODE ─────────────────────────────────────────────────
  getNextEmployeeCode(): Observable<string> {
    return this.http
      .get<ApiResponse<string>>(`${this.baseUrl}/nextCode`, this.options)
      .pipe(map(res => res.data!));
  }

  // ── CHECK DUPLICATE USERNAME ──────────────────────────────────────
  checkDuplicateUsername(userName: string, excludeId: number = 0): Observable<boolean> {
    return this.http
      .post<ApiResponse<null>>(
        `${this.baseUrl}/check-username`,
        { employee_UserName: userName, employee_Id: excludeId },
        this.options
      )
      .pipe(map(res => res.isDuplicate ?? false));
  }
}
