import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface LeaveRequestModel {
  leaveRequest_Id?:           number;
  leaveRequest_RefNo?:        string;
  employee_Id:                number;
  leaveCategory_Id:           number;
  leaveRequest_Reason:        string;
  leaveRequest_FiledOn?:      string;
  leaveRequest_DateFrom:      string;
  leaveRequest_DateTo:        string;
  leaveRequest_TotalDays:     number;
  leaveRequest_TotalHours?:   number;
  leaveRequest_TimeIn?:       string;
  leaveRequest_TimeOut?:      string;
  leaveRequest_Status:        'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  approvedBy_EmployeeId?:     number;
  leaveRequest_ApprovedOn?:   string;
  leaveRequest_CancelReason?: string;
  leaveRequest_CancelledOn?:  string;
  // Joined display fields
  employee_FullName?:         string;
  employee_Department?:       string;
  leaveCategory_Name?:        string;
  leaveCategory_Code?:        string;
  approver_FullName?:         string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class LeaveRequestService {
  private apiUrl = 'http://localhost:5000/api/leaveRequest';
  private options = { withCredentials: true };

  constructor(private http: HttpClient) {}

  // POST /api/leaveRequest/create
  create(request: Partial<LeaveRequestModel>): Observable<LeaveRequestModel> {
    return this.http.post<ApiResponse<LeaveRequestModel>>(
      `${this.apiUrl}/create`, request, this.options
    ).pipe(map(r => r.data));
  }

  // PUT /api/leaveRequest/update
  update(request: Partial<LeaveRequestModel>): Observable<LeaveRequestModel> {
    return this.http.put<ApiResponse<LeaveRequestModel>>(
      `${this.apiUrl}/update`, request, this.options
    ).pipe(map(r => r.data));
  }

  // GET /api/leaveRequest/getById/{id}
  getById(id: number): Observable<LeaveRequestModel> {           // ← ADDED
    return this.http.get<ApiResponse<LeaveRequestModel>>(
      `${this.apiUrl}/getById/${id}`, this.options
    ).pipe(map(r => r.data));
  }

  // GET /api/leaveRequest/getList  → general, no role filter
  getList(): Observable<LeaveRequestModel[]> {                   // ← ADDED
    return this.http.get<ApiResponse<LeaveRequestModel[]>>(
      `${this.apiUrl}/getList`, this.options
    ).pipe(map(r => r.data ?? []));
  }

  // GET /api/leaveRequest/getAll/{actorEmployeeId}  → Admin
  getAll(actorEmployeeId: number): Observable<LeaveRequestModel[]> {
    return this.http.get<ApiResponse<LeaveRequestModel[]>>(
      `${this.apiUrl}/getAll/${actorEmployeeId}`, this.options
    ).pipe(map(r => r.data ?? []));
  }

  // GET /api/leaveRequest/getByDepartment/{actorEmployeeId}  → Approver
  getByDepartment(actorEmployeeId: number): Observable<LeaveRequestModel[]> {
    return this.http.get<ApiResponse<LeaveRequestModel[]>>(
      `${this.apiUrl}/getByDepartment/${actorEmployeeId}`, this.options
    ).pipe(map(r => r.data ?? []));
  }

  // GET /api/leaveRequest/getByEmployee/{employeeId}  → Employee
  getByEmployee(employeeId: number): Observable<LeaveRequestModel[]> {
    return this.http.get<ApiResponse<LeaveRequestModel[]>>(
      `${this.apiUrl}/getByEmployee/${employeeId}`, this.options
    ).pipe(map(r => r.data ?? []));
  }

  // PUT /api/leaveRequest/approve
  approve(leaveRequestId: number, actorEmployeeId: number): Observable<LeaveRequestModel> {
    return this.http.put<ApiResponse<LeaveRequestModel>>(
      `${this.apiUrl}/approve`,
      { leaveRequest_Id: leaveRequestId, actorEmployee_Id: actorEmployeeId },
      this.options
    ).pipe(map(r => r.data));
  }

  // PUT /api/leaveRequest/reject
reject(leaveRequestId: number, actorEmployeeId: number, cancelReason: string): Observable<LeaveRequestModel> {
  return this.http.put<ApiResponse<LeaveRequestModel>>(
    `${this.apiUrl}/reject`,
    { leaveRequest_Id: leaveRequestId, actorEmployee_Id: actorEmployeeId, cancelReason },
    this.options
  ).pipe(map(r => r.data));
}

  // PUT /api/leaveRequest/cancel
  cancel(leaveRequestId: number, actorEmployeeId: number, cancelReason: string): Observable<LeaveRequestModel> {
    return this.http.put<ApiResponse<LeaveRequestModel>>(
      `${this.apiUrl}/cancel`,
      { leaveRequest_Id: leaveRequestId, actorEmployee_Id: actorEmployeeId, cancelReason },
      this.options
    ).pipe(map(r => r.data));
  }
}