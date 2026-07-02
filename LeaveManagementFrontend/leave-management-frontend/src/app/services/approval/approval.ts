import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApprovalModel {
  approval_Id?: number;
  leaveRequest_Id: number;
  approver_EmployeeId: number;
  approval_Status?: string;
  approval_RejectReason?: string;
  approval_ActionOn?: string;
  leaveRequest_RefNo?: string;
  employee_Id?: number;
  leaveCategory_Id?: number;
  leaveRequest_Reason?: string;
  leaveRequest_DateFrom?: string;
  leaveRequest_DateTo?: string;
  leaveRequest_TotalDays?: number;
  leaveRequest_Status?: string;
  employee_FullName?: string;
  employee_Department?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

@Injectable({ providedIn: 'root' })
export class ApprovalService {
  private readonly baseUrl = 'http://localhost:5000/api/approval'; 
  private options = { withCredentials: true };                    

  constructor(private http: HttpClient) {}

  // POST /api/approval/create
  create(approval: ApprovalModel): Observable<ApiResponse<ApprovalModel>> {
    return this.http.post<ApiResponse<ApprovalModel>>(
      `${this.baseUrl}/create`, approval, this.options // 
    );
  }

  // GET /api/approval/getAll
  getAll(): Observable<ApprovalModel[]> {
    return this.http
      .get<ApiResponse<ApprovalModel[]>>(`${this.baseUrl}/getAll`, this.options) // 
      .pipe(map(res => res.data ?? []));
  }

  // GET /api/approval/getById/{id}
  getById(id: number): Observable<ApprovalModel> {
    return this.http
      .get<ApiResponse<ApprovalModel>>(`${this.baseUrl}/getById/${id}`, this.options) // 
      .pipe(map(res => res.data!));
  }

  // GET /api/approval/getByApprover/{approverEmployeeId}
  getByApprover(approverEmployeeId: number): Observable<ApprovalModel[]> {
    return this.http
      .get<ApiResponse<ApprovalModel[]>>(
        `${this.baseUrl}/getByApprover/${approverEmployeeId}`, this.options // 
      )
      .pipe(map(res => res.data ?? []));
  }

  // GET /api/approval/getPendingByApprover/{approverEmployeeId}
  getPendingByApprover(approverEmployeeId: number): Observable<ApprovalModel[]> {
    return this.http
      .get<ApiResponse<ApprovalModel[]>>(
        `${this.baseUrl}/getPendingByApprover/${approverEmployeeId}`, this.options // 
      )
      .pipe(map(res => res.data ?? []));
  }

  // POST /api/approval/approve/{leaveRequestId}/{approverEmployeeId}
  approve(leaveRequestId: number, approverEmployeeId: number): Observable<ApiResponse<ApprovalModel>> {
    return this.http.post<ApiResponse<ApprovalModel>>(
      `${this.baseUrl}/approve/${leaveRequestId}/${approverEmployeeId}`, {}, this.options // 
    );
  }

  // POST /api/approval/reject/{leaveRequestId}/{approverEmployeeId}
  reject(leaveRequestId: number, approverEmployeeId: number, reason: string): Observable<ApiResponse<ApprovalModel>> {
    return this.http.post<ApiResponse<ApprovalModel>>(
      `${this.baseUrl}/reject/${leaveRequestId}/${approverEmployeeId}`, reason, this.options // ✅
    );
  }

  // GET /api/approval/summary
  getSummary(): Observable<any> {
    return this.http
      .get<ApiResponse<any>>(`${this.baseUrl}/summary`, this.options) // ✅
      .pipe(map(res => res.data));
  }
}