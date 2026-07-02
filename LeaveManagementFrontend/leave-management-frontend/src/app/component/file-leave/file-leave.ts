import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LeaveRequestService, LeaveRequestModel } from '../../services/fileLeave/file-leave'; // ✅ fixed
import { LeaveTypeService, LeaveCategoryModel } from '../../services/leaveType/leave-type';
import { EmployeeService } from '../../services/employee/employee-service';

@Component({
  selector: 'app-file-leave',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './file-leave.html',
  styleUrl: './file-leave.css',
  encapsulation: ViewEncapsulation.None
})
export class FileLeave implements OnInit {

  categories: LeaveCategoryModel[] = [];

  selectedCategoryId: number        = 0;
  selectedCategory?: LeaveCategoryModel;

  dateFrom: string  = '';
  dateTo: string    = '';
  reason: string    = '';
  totalDays: number = 0;

  timeIn: string     = '';
  timeOut: string    = '';
  totalHours: number = 0;

  isLoading           = false;
  isLoadingCategories = false;
  successMessage      = '';
  errorMessage        = '';

  loggedInEmployeeId = 0;

  constructor(
    private leaveRequestService: LeaveRequestService, 
    private leaveTypeService: LeaveTypeService,
    private employeeService: EmployeeService
  ) {}

  ngOnInit(): void {
    this.loadSession();
    this.loadCategories();
  }

  // ── Session ───────────────────────────────────────────────────────────
  loadSession(): void {
    this.employeeService.checkSession().subscribe({
      next: (session) => {
        this.loggedInEmployeeId = Number(session.employee_Id);
      },
      error: () => {
        this.errorMessage = 'Session expired.';
      }
    });
  }

  // ── Categories ────────────────────────────────────────────────────────
  loadCategories(): void {
    this.isLoadingCategories = true;
    this.leaveTypeService.getAllCategories().subscribe({
      next: (res) => {
        this.categories          = res.filter(c => c.leaveCategory_Status === 'Active');
        this.isLoadingCategories = false;
      },
      error: () => {
        this.errorMessage        = 'Failed to load leave categories.';
        this.isLoadingCategories = false;
      }
    });
  }

  // ── Category Change ───────────────────────────────────────────────────
  onCategoryChange(): void {
    this.selectedCategory = this.categories.find(
      c => c.leaveCategory_Id === this.selectedCategoryId
    );
    this.resetCalculationFields();
  }

  // ── Calculate Days ────────────────────────────────────────────────────
  calcDays(): void {
    if (!this.dateFrom || !this.dateTo) return;
    const from = new Date(this.dateFrom);
    const to   = new Date(this.dateTo);
    if (to < from) {
      this.totalDays    = 0;
      this.errorMessage = 'Invalid date range.';
      return;
    }
    let count = 0, current = new Date(from);
    while (current <= to) {
      const day = current.getDay();
      if (day !== 0 && day !== 6) count++;
      current.setDate(current.getDate() + 1);
    }
    this.totalDays = count;
  }

  // ── Calculate Hours ───────────────────────────────────────────────────
  calcHours(): void {
    if (!this.timeIn || !this.timeOut) return;
    const [h1, m1] = this.timeIn.split(':').map(Number);
    const [h2, m2] = this.timeOut.split(':').map(Number);
    const diff      = (h2 * 60 + m2) - (h1 * 60 + m1);
    this.totalHours = diff > 0 ? diff / 60 : 0;
  }

  // ── Submit ────────────────────────────────────────────────────────────
  submitLeave(): void {
    this.errorMessage   = '';
    this.successMessage = '';

    if (!this.selectedCategoryId) {
      this.errorMessage = 'Select leave type.';
      return;
    }
    if (!this.reason.trim()) {
      this.errorMessage = 'Reason is required.';
      return;
    }

    const isTimeBased = this.selectedCategory?.leaveCategory_RequiresTime === true;

    if (!isTimeBased && (!this.dateFrom || !this.dateTo || this.totalDays <= 0)) {
      this.errorMessage = 'Invalid date range.';
      return;
    }
    if (isTimeBased && (!this.timeIn || !this.timeOut || this.totalHours <= 0)) {
      this.errorMessage = 'Invalid time range.';
      return;
    }

    const leave: Partial<LeaveRequestModel> = { //  fixed type from LeaveTypeModel
      employee_Id:             this.loggedInEmployeeId,
      leaveCategory_Id:        this.selectedCategoryId,
      leaveRequest_Reason:     this.reason.trim(),
      leaveRequest_DateFrom:   isTimeBased ? undefined : this.dateFrom,
      leaveRequest_DateTo:     isTimeBased ? undefined : this.dateTo,
      leaveRequest_TotalDays:  isTimeBased ? 0 : this.totalDays,
      leaveRequest_TimeIn:     isTimeBased ? this.timeIn  : undefined,
      leaveRequest_TimeOut:    isTimeBased ? this.timeOut : undefined,
      leaveRequest_TotalHours: isTimeBased ? this.totalHours : 0
    };

    this.isLoading = true;
    this.leaveRequestService.create(leave).subscribe({ // fixed method
      next: () => {
        this.successMessage = 'Leave submitted successfully!';
        this.isLoading      = false;
        this.resetForm();
      },
      error: (err: any) => { // ✅ fixed implicit any
        this.errorMessage = err?.error?.message ?? 'Failed to submit leave request.';
        this.isLoading    = false;
      }
    });
  }

  // ── Reset ─────────────────────────────────────────────────────────────
  resetForm(): void {
    this.selectedCategoryId = 0;
    this.selectedCategory   = undefined;
    this.dateFrom           = '';
    this.dateTo             = '';
    this.reason             = '';
    this.totalDays          = 0;
    this.resetCalculationFields();
  }

  resetCalculationFields(): void {
    this.timeIn    = '';
    this.timeOut   = '';
    this.totalHours = 0;
  }
}