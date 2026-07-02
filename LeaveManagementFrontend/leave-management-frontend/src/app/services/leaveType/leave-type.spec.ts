import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface LeaveCategoryModel {
  leaveCategory_Id?:         number;
  leaveCategory_Name:        string;
  leaveCategory_Code:        string;
  leaveCategory_Credits:     number;
  leaveCategory_CreditType:  string;
  leaveCategory_Status?:     string;
  leaveCategory_RequiresTime?: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class LeaveTypeService {

  private apiUrl = 'http://localhost:5000/api/leaveCategory';
  private httpOptions = {
    withCredentials: true,
    headers: new HttpHeaders({ 'Content-Type': 'application/json' })
  };

  constructor(private http: HttpClient) {}

  createLeaveCategory(category: LeaveCategoryModel): Observable<LeaveCategoryModel> {
    return this.http
      .post<ApiResponse<LeaveCategoryModel>>(`${this.apiUrl}/create`, category, this.httpOptions)
      .pipe(map(res => res.data));
  }

  updateLeaveCategory(category: LeaveCategoryModel): Observable<LeaveCategoryModel> {
    return this.http
      .put<ApiResponse<LeaveCategoryModel>>(`${this.apiUrl}/update`, category, this.httpOptions)
      .pipe(map(res => res.data));
  }

  getAllCategories(): Observable<LeaveCategoryModel[]> {
    return this.http
      .get<ApiResponse<LeaveCategoryModel[]>>(`${this.apiUrl}/getAll`, this.httpOptions)
      .pipe(map(res => res.data ?? []));
  }

  deactivateLeaveCategory(id: number): Observable<LeaveCategoryModel> {
    return this.http
      .patch<ApiResponse<LeaveCategoryModel>>(`${this.apiUrl}/deactivate/${id}`, {}, this.httpOptions)
      .pipe(map(res => res.data));
  }
}
