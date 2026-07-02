import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface LeaveCategoryModel {
  leaveCategory_Id:          number;
  leaveCategory_Name:        string;
  leaveCategory_Code:        string;
  leaveCategory_Credits:     number;
  leaveCategory_CreditType:  string;
  leaveCategory_Status?:     string;
  leaveCategory_RequiresTime: boolean;
  createdAt?:                string;
  updatedAt?:                string;
}

// NEW: Returned by /autoAssign endpoint
export interface LeaveCategoryAutoAssignModel {
  leaveCategory_Id:    number;
  leaveCategory_Name:  string;
  leaveCategory_Code:  string;
  leaveCategory_Status: string;
  auto_Credits:        number;
  monthsWorked:        number;
  yearsWorked:         number;
  isOnProbation:       boolean;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class LeaveTypeService {
  private apiUrl = 'http://localhost:5000/api/leaveCategory';
  private options = { withCredentials: true };

  constructor(private http: HttpClient) {}

  // ── GET ALL ──────────────────────────────────────────────────────────
  getAllCategories(): Observable<LeaveCategoryModel[]> {
    return this.http
      .get<ApiResponse<LeaveCategoryModel[]>>(`${this.apiUrl}/getAll`, this.options)
      .pipe(map(res => res.data ?? []));
  }

  // ── CREATE ───────────────────────────────────────────────────────────
  createLeaveCategory(category: LeaveCategoryModel): Observable<LeaveCategoryModel> {
    const payload = {
      ...category,
      leaveCategory_Code: category.leaveCategory_Code.trim().toUpperCase(),
      leaveCategory_Name: category.leaveCategory_Name.trim(),
    };
    return this.http
      .post<ApiResponse<LeaveCategoryModel>>(`${this.apiUrl}/create`, payload, this.options)
      .pipe(map(res => res.data));
  }

  // ── UPDATE ───────────────────────────────────────────────────────────
  updateLeaveCategory(category: LeaveCategoryModel): Observable<LeaveCategoryModel> {
    const payload = {
      ...category,
      leaveCategory_Code: category.leaveCategory_Code.trim().toUpperCase(),
      leaveCategory_Name: category.leaveCategory_Name.trim(),
    };
    return this.http
      .put<ApiResponse<LeaveCategoryModel>>(`${this.apiUrl}/update`, payload, this.options)
      .pipe(map(res => res.data));
  }

  // ── AUTO ASSIGN (NEW) ─────────────────────────────────────────────────
  // Pass employee joiningDate → get auto-computed VL/SL credits back
  getAutoAssignCredits(joiningDate: string): Observable<LeaveCategoryAutoAssignModel[]> {
    return this.http
      .get<ApiResponse<LeaveCategoryAutoAssignModel[]>>(
        `${this.apiUrl}/autoAssign?joiningDate=${joiningDate}`,
        this.options
      )
      .pipe(map(res => res.data ?? []));
  }
}