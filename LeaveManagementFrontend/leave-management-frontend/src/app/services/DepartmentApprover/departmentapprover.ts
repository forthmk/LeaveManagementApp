import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface DepartmentApproverModel {
  deptApprover_Id?:        number;
  department_Name:         string;
  approver_EmployeeId:     number;
  deptApprover_Status?:    string;
  approver_FullName?:      string;
  approver_Code?:          string;
  approver_Role?:          string;
  approver_AccountStatus?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class DepartmentApproverService {

  private apiUrl = 'http://localhost:5000/api/departmentApprover';
  private options = { withCredentials: true };

  constructor(private http: HttpClient) {}

  getAll(): Observable<DepartmentApproverModel[]> {
    return this.http
      .get<ApiResponse<DepartmentApproverModel[]>>(`${this.apiUrl}/getAll`, this.options)
      .pipe(map(res => res.data ?? []));
  }

  create(deptApprover: DepartmentApproverModel): Observable<DepartmentApproverModel> {
    return this.http
      .post<ApiResponse<DepartmentApproverModel>>(`${this.apiUrl}/create`, deptApprover, this.options)
      .pipe(map(res => res.data));
  }

  deactivate(id: number): Observable<DepartmentApproverModel> {
    return this.http
      .patch<ApiResponse<DepartmentApproverModel>>(`${this.apiUrl}/deactivate/${id}`, {}, this.options)
      .pipe(map(res => res.data));
  }

  //  added
  getByDepartment(departmentName: string): Observable<DepartmentApproverModel[]> {
    return this.http
      .get<ApiResponse<DepartmentApproverModel[]>>(
        `${this.apiUrl}/getByDepartment/${departmentName}`, this.options
      )
      .pipe(map(res => res.data ?? []));
  }
}