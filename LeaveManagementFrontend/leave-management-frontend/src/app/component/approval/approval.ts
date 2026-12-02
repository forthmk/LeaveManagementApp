import { Component, OnInit, OnDestroy, inject, NgZone, ChangeDetectorRef, ViewEncapsulation } from '@angular/core';
import { PermissionService } from '../../services/permission/permission';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LeaveRequestService, LeaveRequestModel } from '../../services/fileLeave/file-leave'; // ✅ fixed import
import { EmployeeService } from '../../services/employee/employee-service';

@Component({
  selector: 'app-approval',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './approval.html',
  styleUrl: './approval.css',
  encapsulation: ViewEncapsulation.None
})
export class Pending implements OnInit, OnDestroy {
  /** Permission checks for buttons (see Users page). */
  readonly perms = inject(PermissionService);


  requests: LeaveRequestModel[]         = [];
  filteredRequests: LeaveRequestModel[] = [];
  activeTab: string                     = 'All';
  approverEmployeeId: number            = 0;
  isLoading: boolean                    = false;

  showRejectModal: boolean      = false;
  rejectTargetId: number | null = null;
  rejectReason: string          = '';
  rejectingId: number | null    = null;

  showDetailsModal: boolean               = false;
  detailsTarget: LeaveRequestModel | null = null; // fixed type from LeaveTypeModel 

  toastVisible = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimer: any = null;

  errorMsg: string = '';

  private ngZone = inject(NgZone);

  constructor(
    private leaveRequestService: LeaveRequestService, // ni renamed ko from fileLeaveService
    private employeeService: EmployeeService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void { this.loadSession(); }
  ngOnDestroy(): void { if (this.toastTimer) clearTimeout(this.toastTimer); }

  // ── Toast ─────────────────────────────────────────────────────────────
  notify(message: string, type: 'success' | 'error') {
    if (this.toastTimer) { clearTimeout(this.toastTimer); this.toastTimer = null; }
    this.toastMessage = message; this.toastType = type; this.toastVisible = true;
    this.cdr.detectChanges();
    this.toastTimer = window.setTimeout(() => {
      this.ngZone.run(() => {
        this.toastVisible = false; this.toastMessage = '';
        this.toastTimer = null; this.cdr.detectChanges();
      });
    }, 3500);
  }

  // ── Session ───────────────────────────────────────────────────────────
  loadSession(): void {
    this.employeeService.checkSession().subscribe({
      next: (session) => {
        this.ngZone.run(() => {
          this.approverEmployeeId = Number(session.employee_Id);
          this.loadRequests();
        });
      },
      error: () => this.ngZone.run(() => this.notify('Session expired.', 'error'))
    });
  }

  // ── Load Requests ─────────────────────────────────────────────────────
  loadRequests(): void {
    this.isLoading = true;
    this.leaveRequestService.getByDepartment(this.approverEmployeeId).subscribe({ 
      next: (data: LeaveRequestModel[]) => { // explixit any resolve the error
        this.ngZone.run(() => {
          this.requests  = data; //  removed manual filter — SP handles it
          this.isLoading = false;
          this.applyFilter();
          this.cdr.detectChanges();
        });
      },
      error: (err: any) => { // explixit any resolve the error
        this.ngZone.run(() => {
          this.notify(err?.error?.message ?? 'Failed to load requests.', 'error');
          this.isLoading = false;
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

  get pendingCount(): number {
    return this.requests.filter(r => r.leaveRequest_Status === 'Pending').length;
  }

  // ── Helpers ───────────────────────────────────────────────────────────
  getCategoryName(req: LeaveRequestModel): string {
    return req.leaveCategory_Name ?? ('Leave #' + req.leaveCategory_Id);
  }

  getEmployeeName(req: LeaveRequestModel): string {
    return req.employee_FullName ?? 'Employee #' + req.employee_Id;
  }

  getEmployeeDepartment(req: LeaveRequestModel): string {
    return req.employee_Department ?? '';
  }

  // ── Approve ───────────────────────────────────────────────────────────
  approve(id: number): void {
    this.leaveRequestService.approve(id, this.approverEmployeeId).subscribe({ 
      next: () => {
        this.ngZone.run(() => {
          this.notify('Leave request approved successfully!', 'success');
          this.loadRequests();
          this.cdr.detectChanges();
        });
      },
      error: (err: any) => { //  implicit any para mawala error
        this.ngZone.run(() => {
          this.notify(err?.error?.message ?? 'Failed to approve.', 'error');
          this.cdr.detectChanges();
        });
      }
    });
  }

  // ── Reject Modal ──────────────────────────────────────────────────────
  openRejectModal(id: number): void {
    this.rejectTargetId  = id;
    this.rejectReason    = '';
    this.errorMsg        = '';
    this.showRejectModal = true;
    this.cdr.detectChanges();
  }

  closeRejectModal(): void {
    if (this.rejectingId !== null) return;
    this.showRejectModal = false;
    this.rejectTargetId  = null;
    this.rejectReason    = '';
    this.errorMsg        = '';
    this.cdr.detectChanges();
  }

  confirmReject(): void {
    if (!this.rejectTargetId) return;
    if (!this.rejectReason.trim()) { this.errorMsg = 'Please enter a rejection reason.'; return; }
    this.rejectingId = this.rejectTargetId;
    this.leaveRequestService.reject( 
      this.rejectTargetId!, this.approverEmployeeId, this.rejectReason.trim()
    ).subscribe({
      next: () => {
        this.ngZone.run(() => {
          this.notify('Leave request rejected.', 'success');
          this.rejectingId    = null;
          this.showRejectModal = false;
          this.rejectTargetId = null;
          this.rejectReason   = '';
          this.loadRequests();
          this.cdr.detectChanges();
        });
      },
      error: (err: any) => { // implicit any
        this.ngZone.run(() => {
          this.notify(err?.error?.message ?? 'Failed to reject.', 'error');
          this.rejectingId = null;
          this.cdr.detectChanges();
        });
      }
    });
  }

  // ── Details Modal ─────────────────────────────────────────────────────
  openDetails(req: LeaveRequestModel): void { // fixed type from LeaveTypeModel
    this.detailsTarget    = req;
    this.showDetailsModal = true;
    this.cdr.detectChanges();
  }

  closeDetails(): void {
    this.showDetailsModal = false;
    this.detailsTarget    = null;
    this.cdr.detectChanges();
  }

  // ── Avatar ────────────────────────────────────────────────────────────
  getInitials(name: string): string {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    return parts.length >= 2
      ? parts[0][0].toUpperCase() + parts[parts.length - 1][0].toUpperCase()
      : name[0].toUpperCase();
  }

  getAvatarColor(name: string): string {
    const colors = [
      { bg: '#E6F1FB', color: '#185FA5' },
      { bg: '#EAF3DE', color: '#3B6D11' },
      { bg: '#FBEAF0', color: '#993556' },
      { bg: '#FAEEDA', color: '#BA7517' },
      { bg: '#EEEDFE', color: '#534AB7' },
      { bg: '#D1FAE5', color: '#065F46' },
    ];
    const index = name ? name.charCodeAt(0) % colors.length : 0;
    return `background:${colors[index].bg}; color:${colors[index].color}`;
  }

  formatDate(date: string | undefined): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short', day: '2-digit', year: 'numeric'
    });
  }

  getStatusClass(status: string | undefined): string {
    switch (status) {
      case 'Pending':   return 'badge-pending';
      case 'Approved':  return 'badge-approved';
      case 'Rejected':  return 'badge-rejected';
      case 'Cancelled': return 'badge-cancelled';
      default:          return '';
    }
  }
}