import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface ReportSummaryModel {
  totalRequests: number;
  totalApproved: number;
  totalRejected: number;
  totalPending:  number;
}

export interface ReportByTypeModel {
  leaveCategory_Code: string;
  leaveCategory_Name: string;
  totalCount:         number;
}

export interface ReportByDepartmentModel {
  employee_Department: string;
  totalCount:          number;
}

export interface ReportDetailModel {
  employee_FullName:    string;
  employee_Department:  string;
  vl_Credits:           number;
  vl_Used:              number;
  vl_Left:              number;
  sl_Credits:           number;
  sl_Used:              number;
  sl_Left:              number;
  total_DaysUsed:       number;
}

interface ApiResponse<T> {
  success: boolean;
  data:    T;
}

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private apiUrl = 'http://localhost:5000/api/reports';
  private options = { withCredentials: true };

  constructor(private http: HttpClient) {}

getSummary(year: number): Observable<ReportSummaryModel> {
  return this.http
    .get<ApiResponse<ReportSummaryModel>>(`${this.apiUrl}/summary?year=${year}`, this.options)
    .pipe(map(res => res.data));
}

getByType(year: number): Observable<ReportByTypeModel[]> {
  return this.http
    .get<ApiResponse<ReportByTypeModel[]>>(`${this.apiUrl}/by-type?year=${year}`, this.options)
    .pipe(map(res => res.data ?? []));
}

getByDepartment(year: number): Observable<ReportByDepartmentModel[]> {
  return this.http
    .get<ApiResponse<ReportByDepartmentModel[]>>(`${this.apiUrl}/by-department?year=${year}`, this.options)
    .pipe(map(res => res.data ?? []));
}

getDetail(year: number, department?: string): Observable<ReportDetailModel[]> {
  const dept = department ? `&department=${department}` : '';
  return this.http
    .get<ApiResponse<ReportDetailModel[]>>(`${this.apiUrl}/detail?year=${year}${dept}`, this.options)
    .pipe(map(res => res.data ?? []));
}

  exportCsv(year: number, department?: string): void {
    const dept = department ? `&department=${department}` : '';
    window.open(`${this.apiUrl}/export-csv?year=${year}${dept}`, '_blank');
  }
}