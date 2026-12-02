import { Component, OnInit, OnDestroy, inject, NgZone, ChangeDetectorRef, ViewEncapsulation } from '@angular/core';
import { PermissionService } from '../../services/permission/permission';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LeaveRequestService, LeaveRequestModel } from '../../services/fileLeave/file-leave';
import { LeaveTypeService, LeaveCategoryModel } from '../../services/leaveType/leave-type';
import { EmployeeModel, EmployeeService } from '../../services/employee/employee-service';
import { BalancesService, LeaveBalanceModel } from '../../services/balances/balances';
import { DepartmentApproverService } from '../../services/DepartmentApprover/departmentapprover';
import { ApprovalService } from '../../services/approval/approval';


@Component({
  selector: 'app-my-request',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './my-request.html',
  styleUrl: './my-request.css',
  encapsulation: ViewEncapsulation.None
})
export class MyRequest implements OnInit, OnDestroy {
  /** Permission checks for buttons (see Users page). */
  readonly perms = inject(PermissionService);


  requests: LeaveRequestModel[] = [];
  filteredRequests: LeaveRequestModel[] = [];
  activeTab: string = 'All';
  employeeId: number = 0;
  isLoading: boolean = false;
  session: any = null;

  // ── Leave Balances ────────────────────────────────────────────────────
  balances: LeaveBalanceModel[] = [];

  // ── Cancel Modal ──────────────────────────────────────────────────────
  showCancelModal: boolean = false;
  cancelTargetId: number | null = null;
  cancelTargetRefNo: string = '';
  cancelReason: string = '';
  cancellingId: number | null = null;

  // ── File Leave Modal ──────────────────────────────────────────────────
  showFileLeaveModal: boolean = false;
  categories: LeaveCategoryModel[] = [];
  selectedCategoryId: number = 0;
  selectedCategory?: LeaveCategoryModel;
  dateFrom: string = '';
  dateTo: string = '';
  reason: string = '';
  totalDays: number = 0;
  timeIn: string = '';
  timeOut: string = '';
  totalHours: number = 0;
  isSubmitting: boolean = false;
  isLoadingCategories: boolean = false;

  // ── Error / Toast ─────────────────────────────────────────────────────
  errorMsg: string = '';
  toastVisible = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimer: any = null;

  //lagay me ng employeeRole
  employeeRole: string = '';


  private ngZone = inject(NgZone);

  constructor(
    private leaveRequestService: LeaveRequestService,
    private leaveTypeService: LeaveTypeService,
    private employeeService: EmployeeService,
    private balancesService: BalancesService,
    private deptApproverService: DepartmentApproverService,
    private approvalService: ApprovalService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void { this.loadSession(); }
  ngOnDestroy(): void { if (this.toastTimer) clearTimeout(this.toastTimer); }

  // ── Toast ─────────────────────────────────────────────────────────────
  notify(message: string, type: 'success' | 'error') {
    if (this.toastTimer) { clearTimeout(this.toastTimer); this.toastTimer = null; }
    this.toastMessage = message;
    this.toastType = type;
    this.toastVisible = true;
    this.cdr.detectChanges();
    this.toastTimer = window.setTimeout(() => {
      this.ngZone.run(() => {
        this.toastVisible = false;
        this.toastMessage = '';
        this.toastTimer = null;
        this.cdr.detectChanges();
      });
    }, 3500);
  }

  get today(): string {
    return new Date().toISOString().split('T')[0];
  }

  get minDateTo(): string {
    return this.dateFrom || this.today;
  }

  private showValidationError(msg: string) {
    this.errorMsg = msg;
    setTimeout(() => { this.errorMsg = ''; this.cdr.detectChanges(); }, 2500);
  }

  // ── Session ───────────────────────────────────────────────────────────
  loadSession(): void {
    this.employeeService.checkSession().subscribe({
      next: (session) => {
        this.ngZone.run(() => {
          this.session = session;
          this.employeeId = Number(session.employee_Id);
          this.loadMyRequests();
          this.loadBalances();
        });
      },
      error: () => this.ngZone.run(() => this.notify('Session expired.', 'error'))
    });
  }

  // ── Load Balances ─────────────────────────────────────────────────────
  loadBalances(): void {
    this.balancesService.getByEmployee(this.employeeId).subscribe({
      next: data => {
        this.ngZone.run(() => {
          this.balances = data;
          this.cdr.detectChanges();
        });
      },
      error: () => { }
    });
  }

  // ── Load Requests ─────────────────────────────────────────────────────
  loadMyRequests(): void {
    this.isLoading = true;
    this.leaveRequestService.getByEmployee(this.employeeId).subscribe({
      next: (data) => {
        this.ngZone.run(() => {
          this.requests = data;
          this.isLoading = false;
          this.applyFilter();
          this.cdr.detectChanges();
        });
      },
      error: () => {
        this.ngZone.run(() => {
          this.notify('Failed to load leave requests.', 'error');
          this.isLoading = false;
          this.cdr.detectChanges();
        });
      }
    });
  }

  // ── File Leave Modal ──────────────────────────────────────────────────
  openFileLeaveModal(): void {
    this.resetFileLeaveForm();
    this.calcDays();
    this.dateFrom = this.today;
    this.showFileLeaveModal = true;
    if (this.categories.length === 0) this.loadCategories();
    this.cdr.detectChanges();
  }

  closeFileLeaveModal(): void {
    if (this.isSubmitting) return;
    this.showFileLeaveModal = false;
    this.resetFileLeaveForm();
    this.cdr.detectChanges();
  }

  loadCategories(): void {
    this.isLoadingCategories = true;
    this.leaveTypeService.getAllCategories().subscribe({
      next: (res) => {
        this.ngZone.run(() => {
          this.categories = res.filter(c => c.leaveCategory_Status === 'Active');
          this.isLoadingCategories = false;
          this.cdr.detectChanges();
        });
      },
      error: () => {
        this.ngZone.run(() => {
          this.notify('Failed to load categories.', 'error');
          this.isLoadingCategories = false;
          this.cdr.detectChanges();
        });
      }
    });
  }

  onCategoryChange(): void {
    this.selectedCategory = this.categories.find(c => c.leaveCategory_Id === this.selectedCategoryId);
    this.dateFrom = this.selectedCategory?.leaveCategory_RequiresTime ? this.today : '';
    this.dateTo = '';
    this.totalDays = 0;
    this.timeIn = '';
    this.timeOut = '';
    this.totalHours = 0;
    this.errorMsg = '';
  }

  calcDays(): void {
    this.errorMsg = '';
    if (!this.dateFrom || !this.dateTo) return;
    const from = new Date(this.dateFrom);
    const to = new Date(this.dateTo);
    if (to < from) {
      this.ngZone.run(() => {
        this.showValidationError('Date To cannot be earlier than Date From.');
        this.totalDays = 0;
        this.cdr.detectChanges();
      });
      return;
    }

    // ── Overlap check ──────────────────────────────────────────────
    if (this.hasDateOverlap(this.dateFrom, this.dateTo)) {
      this.ngZone.run(() => {
        this.showValidationError('Selected dates overlap with an existing approved leave.');
        this.totalDays = 0;
        this.cdr.detectChanges();
      });
      return;
    }

    let count = 0, cur = new Date(from);
    while (cur <= to) {
      const d = cur.getDay();
      if (d !== 0 && d !== 6) count++;
      cur.setDate(cur.getDate() + 1);
    }
    this.ngZone.run(() => {
      this.totalDays = count;
      // warn immediately when days exceed balance
      if (this.hasExceededBalance()) {
        this.showValidationError('Sorry, too many leave days requested. You only have ' +
          (this.selectedCategoryBalance!.leaveBalance_Remaining ??
            (this.selectedCategoryBalance!.leaveBalance_TotalCredits - this.selectedCategoryBalance!.leaveBalance_UsedDays)) +
          ' day(s) remaining for this leave type.');
      }
      this.cdr.detectChanges();
    });
  }

  calcHours(): void {
    if (!this.timeIn || !this.timeOut) return;

    const [h1, m1] = this.timeIn.split(':').map(Number);
    const [h2, m2] = this.timeOut.split(':').map(Number);

    const startMins = h1 * 60 + m1;
    const endMins = h2 * 60 + m2;
    const regularStart = 8 * 60;
    const lateEnd = 19 * 60;
    const lunchStart = 11 * 60;
    const lunchEnd = 12 * 60;
    const gapStart = 17 * 60;
    const gapEnd = 18 * 60;

    if (startMins < regularStart) {
      this.showValidationError('Time In cannot be earlier than 8:00 AM.');
      this.timeIn = ''; this.totalHours = 0; return;
    }
    if (endMins > lateEnd) {
      this.showValidationError('Time Out cannot be later than 7:00 PM.');
      this.timeOut = ''; this.totalHours = 0; return;
    }
    if (endMins <= startMins) {
      this.showValidationError('Time Out must be after Time In.');
      this.totalHours = 0; return;
    }
    if (startMins >= gapStart && startMins < gapEnd) {
      this.showValidationError('5:00 PM – 6:00 PM is not a working hour.');
      this.timeIn = ''; this.totalHours = 0; return;
    }
    if (endMins > gapStart && endMins <= gapEnd) {
      this.showValidationError('5:00 PM – 6:00 PM is not a working hour.');
      this.timeOut = ''; this.totalHours = 0; return;
    }

    let diff = endMins - startMins;

    const lunchOverlapStart = Math.max(startMins, lunchStart);
    const lunchOverlapEnd = Math.min(endMins, lunchEnd);
    diff -= Math.max(0, lunchOverlapEnd - lunchOverlapStart);

    const gapOverlapStart = Math.max(startMins, gapStart);
    const gapOverlapEnd = Math.min(endMins, gapEnd);
    diff -= Math.max(0, gapOverlapEnd - gapOverlapStart);

    this.totalHours = diff > 0 ? parseFloat((diff / 60).toFixed(2)) : 0;
    this.cdr.detectChanges();
  }

  // ── Balance Helpers ───────────────────────────────────────────────────
  get selectedCategoryBalance(): LeaveBalanceModel | undefined {
    return this.balances.find(b =>
      b.leaveCategory_Id === this.selectedCategoryId &&
      b.leaveBalance_Year === new Date().getFullYear()
    );
  }

  // here is for exceed balance na once he or she exceeed the balance he/she can no longer file a leave request kase ubos na yong balance nya
  hasExceededBalance(): boolean {
    if (!this.selectedCategoryBalance) return false;
    const remaining = this.selectedCategoryBalance.leaveBalance_Remaining ??
      (this.selectedCategoryBalance.leaveBalance_TotalCredits - this.selectedCategoryBalance.leaveBalance_UsedDays);
    return this.totalDays > remaining;
  }


  //  check the overlap dates 
  hasDateOverlap(dateFrom: string, dateTo: string): boolean {
    const newFrom = new Date(dateFrom);
    const newTo = new Date(dateTo);
    newFrom.setHours(0, 0, 0, 0);
    newTo.setHours(0, 0, 0, 0);

    return this.requests.some(r => {
      if (r.leaveRequest_Status !== 'Approved') return false;
      if (!r.leaveRequest_DateFrom || !r.leaveRequest_DateTo) return false;
      const existFrom = new Date(r.leaveRequest_DateFrom);
      const existTo = new Date(r.leaveRequest_DateTo);
      return newFrom <= existTo && newTo >= existFrom
    })
  }

  hasBalance(categoryId: number): boolean {
    return this.balances.some(b =>
      b.leaveCategory_Id === categoryId &&
      b.leaveBalance_Year === new Date().getFullYear()
    );
  }

  //  categories WITH balance
  get availableCategories(): LeaveCategoryModel[] {
    return this.categories.filter(c => this.hasBalance(c.leaveCategory_Id));
  }

  //  categories WITHOUT balance
  get unavailableCategories(): LeaveCategoryModel[] {
    return this.categories.filter(c => !this.hasBalance(c.leaveCategory_Id));
  }

  // ── Submit Leave ──────────────────────────────────────────────────────
  submitLeave(): void {
    this.errorMsg = '';

    if (!this.selectedCategoryId) {
      this.showValidationError('Please select a leave type.');
      return;
    }

    //  block if no balance assigned
    if (!this.selectedCategoryBalance) {
      this.showValidationError('You have no assigned balance for this leave type. Please contact your admin.');
      return;
    }

    if (!this.reason.trim()) {
      this.showValidationError('Please enter a reason.');
      return;
    }

    // add this block after the balance check
    if (this.dateFrom && this.dateTo && this.hasDateOverlap(this.dateFrom, this.dateTo)) {
      this.showValidationError('Selected dates overlap with an existing approved leave.');
      return;
    }

    //balance exceed checker 
    if (!this.selectedCategory?.leaveCategory_RequiresTime && this.hasExceededBalance()) {
      this.showValidationError('Sorry, too many leave days requested. You only have ' +
        (this.selectedCategoryBalance!.leaveBalance_Remaining ??
          (this.selectedCategoryBalance!.leaveBalance_TotalCredits - this.selectedCategoryBalance!.leaveBalance_UsedDays)) +
        ' day(s) remaining for this leave type.');
      return;
    }

    const isTimeBased = this.selectedCategory?.leaveCategory_RequiresTime === true;

    if (!isTimeBased && (!this.dateFrom || !this.dateTo || this.totalDays <= 0)) {
      this.showValidationError('Please select a valid date range.');
      return;
    }
    if (isTimeBased && (!this.timeIn || !this.timeOut || this.totalHours <= 0)) {
      this.showValidationError('Please enter a valid time range.');
      return;
    }
    if (isTimeBased && this.dateFrom && this.dateTo) {
      const from = new Date(this.dateFrom);
      const to = new Date(this.dateTo);
      if (to < from) {
        this.showValidationError('Date To cannot be earlier than Date From.');
        return;
      }
    }

    const leave: Partial<LeaveRequestModel> = {
      employee_Id: this.employeeId,
      leaveCategory_Id: this.selectedCategoryId,
      leaveRequest_Reason: this.reason.trim(),
      leaveRequest_DateFrom: isTimeBased ? (this.dateFrom || undefined) : this.dateFrom,
      leaveRequest_DateTo: isTimeBased ? (this.dateTo || undefined) : this.dateTo,
      leaveRequest_TotalDays: isTimeBased ? (this.totalDays || 0) : this.totalDays,
      leaveRequest_TimeIn: isTimeBased ? this.timeIn : undefined,
      leaveRequest_TimeOut: isTimeBased ? this.timeOut : undefined,
      leaveRequest_TotalHours: isTimeBased ? this.totalHours : 0,
    };

    this.isSubmitting = true;
    this.leaveRequestService.create(leave).subscribe({
      next: (createdLeave) => {
        this.ngZone.run(() => {
          const dept = this.session?.employee_Department ?? '';
          if (dept) {
            this.deptApproverService.getByDepartment(dept).subscribe({
              next: (approvers) => {
                if (approvers.length > 0) {
                  this.approvalService.create({
                    leaveRequest_Id: createdLeave.leaveRequest_Id!,
                    approver_EmployeeId: approvers[0].approver_EmployeeId
                  }).subscribe({
                    next: () => console.log('Approval record created'),
                    error: (err) => console.error(' Failed to create approval record', err)
                  });
                } else {
                  console.warn('⚠️ No approver found for department:', dept);
                }
              },
              error: (err) => console.error(' Failed to get department approver', err)
            });
          }

          this.notify('Leave request submitted successfully!', 'success');
          this.showFileLeaveModal = false;
          this.resetFileLeaveForm();
          this.isSubmitting = false;
          this.loadMyRequests();
          this.loadBalances();
          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        this.ngZone.run(() => {
          this.notify(err?.error?.message ?? 'Failed to submit request.', 'error');
          this.isSubmitting = false;
          this.cdr.detectChanges();
        });
      }
    });
  }

  resetFileLeaveForm(): void {
    this.selectedCategoryId = 0;
    this.selectedCategory = undefined;
    this.dateFrom = '';
    this.dateTo = '';
    this.reason = '';
    this.totalDays = 0;
    this.timeIn = '';
    this.timeOut = '';
    this.totalHours = 0;
    this.errorMsg = '';
  }

  // ── Cancel Modal ──────────────────────────────────────────────────────
  openCancelModal(id: number | undefined, refNo: string | undefined): void {
    if (!id) return;
    this.cancelTargetId = id;
    this.cancelTargetRefNo = refNo ?? '';
    this.cancelReason = '';
    this.showCancelModal = true;
    this.cdr.detectChanges();
  }

  closeCancelModal(): void {
    if (this.cancellingId !== null) return;
    this.showCancelModal = false;
    this.cancelTargetId = null;
    this.cancelTargetRefNo = '';
    this.cancelReason = '';
    this.cdr.detectChanges();
  }

  confirmCancel(): void {
    if (!this.cancelTargetId) return;
    if (!this.cancelReason.trim()) {
      this.showValidationError('Please enter a cancellation reason.');
      return;
    }
    this.cancellingId = this.cancelTargetId;
    this.leaveRequestService.cancel(
      this.cancelTargetId!, this.employeeId, this.cancelReason.trim()
    ).subscribe({
      next: () => {
        this.ngZone.run(() => {
          this.notify('Leave request cancelled successfully.', 'success');
          this.cancellingId = null;
          this.showCancelModal = false;
          this.cancelTargetId = null;
          this.cancelTargetRefNo = '';
          this.cancelReason = '';
          this.loadMyRequests();
          this.loadBalances();
          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        this.ngZone.run(() => {
          this.notify(err?.error?.message ?? 'Failed to cancel request.', 'error');
          this.cancellingId = null;
          this.showCancelModal = false;
          this.cancelTargetId = null;
          this.cancelTargetRefNo = '';
          this.cancelReason = '';
          this.cdr.detectChanges();
        });
      }
    });
  }

  // ── Tabs ──────────────────────────────────────────────────────────────
  setTab(tab: string): void { this.activeTab = tab; this.applyFilter(); }

  applyFilter(): void {
    this.filteredRequests = this.activeTab === 'All'
      ? this.requests
      : this.requests.filter(r => r.leaveRequest_Status === this.activeTab);
  }

  formatDate(date: string | undefined): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: '2-digit'
    });
  }

  getStatusClass(status: string | undefined): string {
    switch (status) {
      case 'Pending': return 'badge-pending';
      case 'Approved': return 'badge-approved';
      case 'Rejected': return 'badge-rejected';
      case 'Cancelled': return 'badge-cancelled';
      default: return '';
    }
  }
}