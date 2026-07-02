import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface CalendarModel {
  calendar_Id?: number;
  leaveRequest_Id?: number;
  employee_Id?: number;
  calendar_Title?: string;
  calendar_DateFrom?: string;
  calendar_DateTo?: string;
  calendar_TotalDays?: number;
  calendar_Department?: string;
  employee_FullName?: string;
  employee_Code?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

@Injectable({ providedIn: 'root' })
export class CalendarService {

  private readonly baseUrl = 'http://localhost:5000/api/calendar'; // ✅ fixed
  private options = { withCredentials: true };                      // 

  constructor(private http: HttpClient) {}




  // GET /api/calendar/getAll
  getAll(): Observable<CalendarModel[]> {
    return this.http
      .get<ApiResponse<CalendarModel[]>>(
        `${this.baseUrl}/getAll`, this.options  // ✅ added options
      )
      .pipe(map(res => res.data ?? []));
  }

  // GET /api/calendar/getById/{calendarId}
  getById(calendarId: number): Observable<CalendarModel> {
    return this.http
      .get<ApiResponse<CalendarModel>>(
        `${this.baseUrl}/getById/${calendarId}`, this.options  // ✅ added options
      )
      .pipe(map(res => res.data!));
  }

  // GET /api/calendar/getByEmployee/{employeeId}
  getByEmployee(employeeId: number): Observable<CalendarModel[]> {
    return this.http
      .get<ApiResponse<CalendarModel[]>>(
        `${this.baseUrl}/getByEmployee/${employeeId}`, this.options  // ✅ added options
      )
      .pipe(map(res => res.data ?? []));
  }

  // GET /api/calendar/getByDepartment/{departmentName}
  getByDepartment(departmentName: string): Observable<CalendarModel[]> {
    return this.http
      .get<ApiResponse<CalendarModel[]>>(
        `${this.baseUrl}/getByDepartment/${departmentName}`, this.options  // ✅ added options
      )
      .pipe(map(res => res.data ?? []));
  }

  // GET /api/calendar/getByDateRange
  getByDateRange(startDate: string, endDate: string): Observable<CalendarModel[]> {
    return this.http
      .get<ApiResponse<CalendarModel[]>>(
        `${this.baseUrl}/getByDateRange`,
        { params: { startDate, endDate }, withCredentials: true }  // ✅ fixed
      )
      .pipe(map(res => res.data ?? []));
  }
create(leaveRequestId: number): Observable<any> {
  return this.http.post(`${this.baseUrl}/create`, { leaveRequest_Id: leaveRequestId }, this.options);
}
}