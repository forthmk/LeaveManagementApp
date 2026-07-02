import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface HolidayModel {
  holiday_Id?: number;
  holiday_Name: string;
  holiday_Date: string;
  holiday_Description?: string;
  is_Active?: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

@Injectable({ providedIn: 'root' })
export class HolidayService {
  private readonly baseUrl = 'http://localhost:5000/api/holiday'; 

  constructor(private http: HttpClient) {}

  // GET /api/holiday/getAll
  getAll(): Observable<HolidayModel[]> {
    return this.http
      .get<ApiResponse<HolidayModel[]>>(`${this.baseUrl}/getAll`)
      .pipe(map(res => res.data ?? []));
  }

  // GET /api/holiday/getById/{id}
  getById(id: number): Observable<HolidayModel> {
    return this.http
      .get<ApiResponse<HolidayModel>>(`${this.baseUrl}/getById/${id}`)
      .pipe(map(res => res.data!));
  }

  // GET /api/holiday/getByDateRange
  getByDateRange(startDate: string, endDate: string): Observable<HolidayModel[]> {
    return this.http
      .get<ApiResponse<HolidayModel[]>>(
        `${this.baseUrl}/getByDateRange`,
        { params: { startDate, endDate } }
      )
      .pipe(map(res => res.data ?? []));
  }

  // POST /api/holiday/create
  create(holiday: HolidayModel): Observable<ApiResponse<HolidayModel>> {
    return this.http.post<ApiResponse<HolidayModel>>(
      `${this.baseUrl}/create`,
      holiday
    );
  }

  // PUT /api/holiday/update
  update(holiday: HolidayModel): Observable<ApiResponse<HolidayModel>> {
    return this.http.put<ApiResponse<HolidayModel>>(
      `${this.baseUrl}/update`,
      holiday
    );
  }

  // DELETE /api/holiday/delete/{id}
  delete(id: number): Observable<ApiResponse<boolean>> {
    return this.http.delete<ApiResponse<boolean>>(
      `${this.baseUrl}/delete/${id}`
    );
  }
}