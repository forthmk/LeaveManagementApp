import {
  Component, OnInit, OnDestroy, inject,
  NgZone, ChangeDetectorRef, ViewEncapsulation
} from '@angular/core';
import { PermissionService } from '../../services/permission/permission';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LeaveRequestService, LeaveRequestModel } from '../../services/fileLeave/file-leave';
import { EmployeeService } from '../../services/employee/employee-service';

@Component({
  selector: 'app-all-requests',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './all-request.html',
  styleUrl:    './all-request.css',
  encapsulation: ViewEncapsulation.None
})
export class AllRequests implements OnInit, OnDestroy {
  /** Permission checks for buttons (see Users page). */
  readonly perms = inject(PermissionService);


  requests: LeaveRequestModel[] = [];
  isLoading = false;

  // Session
  employeeId   = 0;
  employeeRole = ''; // 'Admin' | 'Approver' | 'Employee'

  // Tabs
  activeTab: 'All' | 'Pending' | 'Approved' | 'Rejected' | 'Cancelled' = 'All';
  tabs: Array<'All' | 'Pending' | 'Approved' | 'Rejected' | 'Cancelled'> =
    ['All', 'Pending', 'Approved', 'Rejected', 'Cancelled'];

  // Reject modal
  showRejectModal   = false;
  rejectReason      = '';
  rejectTargetId: number | null = null;

  // Toast
  toastVisible = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimer: any = null;

   //for pagination etong variable na toh
  currentPage = 1;
  itemsPerPage = 9;

  searchTerm: string = '';

  private ngZone = inject(NgZone);

  constructor(
    private leaveRequestService: LeaveRequestService,
    private employeeService: EmployeeService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void { this.loadSession(); }
  ngOnDestroy(): void { if (this.toastTimer) clearTimeout(this.toastTimer); }

  // ── Session ──────────────────────────────────────────────────────────
  loadSession(): void {
    this.employeeService.checkSession().subscribe({
      next: (session) => {
        this.ngZone.run(() => {
          this.employeeId   = Number(session.employee_Id);
          this.employeeRole = session.role ?? 'Employee';
          this.loadRequests();
        });
      },
      error: () => this.ngZone.run(() => this.notify('Session expired.', 'error'))
    });
  }

 

  // ── Load based on role ────────────────────────────────────────────────
  loadRequests(): void {
    this.isLoading = true;
    const role = this.employeeRole;

    const source$ =
      role === 'Admin'    ? this.leaveRequestService.getAll(this.employeeId) :
      role === 'Approver' ? this.leaveRequestService.getByDepartment(this.employeeId) :
                            this.leaveRequestService.getByEmployee(this.employeeId);

    source$.subscribe({
      next: (data) => {
        this.ngZone.run(() => {
          this.requests  = data;
          this.isLoading = false;
          this.cdr.detectChanges();
        });
      },
      error: () => {
        this.ngZone.run(() => {
          this.notify('Failed to load requests.', 'error');
          this.isLoading = false;
          this.cdr.detectChanges();
        });
      }
    });
  }

  // ── Tabs ──────────────────────────────────────────────────────────────
  setTab(tab: typeof this.activeTab): void { 
    this.activeTab = tab;
    this.currentPage = 1; // reset page on tab swtich 
  
  }

get filteredRequests(): LeaveRequestModel[] {
  if (this.activeTab === 'All') return this.requests;
  return this.requests.filter(r => r.leaveRequest_Status === this.activeTab);
}

  getTabCount(tab: typeof this.activeTab): number {
    if (tab === 'All') return this.requests.length;
    return this.requests.filter(r => r.leaveRequest_Status === tab).length;
  }

  // ── Role helpers ──────────────────────────────────────────────────────
  get canApprove(): boolean {
    return this.employeeRole === 'Admin' || this.employeeRole === 'Approver';
  }

  // ── Approve ───────────────────────────────────────────────────────────
  onApprove(requestId: number): void {
    this.leaveRequestService.approve(requestId, this.employeeId).subscribe({
      next: () => {
        this.notify('Request approved successfully.', 'success');
        this.loadRequests();
      },
      error: (err) => this.notify(err?.error?.message ?? 'Approve failed.', 'error')
    });
  }

  // ── Reject modal ──────────────────────────────────────────────────────
  openRejectModal(requestId: number): void {
    this.rejectTargetId = requestId;
    this.rejectReason   = '';
    this.showRejectModal = true;
  }

  closeRejectModal(): void {
    this.showRejectModal = false;
    this.rejectTargetId  = null;
    this.rejectReason    = '';
  }

  confirmReject(): void {
    if (!this.rejectReason.trim()) {
      this.notify('Rejection reason is required.', 'error');
      return;
    }
    this.leaveRequestService.reject(
      this.rejectTargetId!, this.employeeId, this.rejectReason
    ).subscribe({
      next: () => {
        this.closeRejectModal();
        this.notify('Request rejected.', 'success');
        this.loadRequests();
      },
      error: (err) => this.notify(err?.error?.message ?? 'Reject failed.', 'error')
    });
  }

  // ── Toast ─────────────────────────────────────────────────────────────
  notify(message: string, type: 'success' | 'error'): void {
    if (this.toastTimer) { clearTimeout(this.toastTimer); this.toastTimer = null; }
    this.toastMessage = message;
    this.toastType    = type;
    this.toastVisible = true;
    this.cdr.detectChanges();
    this.toastTimer = window.setTimeout(() => {
      this.ngZone.run(() => {
        this.toastVisible = false;
        this.toastTimer   = null;
        this.cdr.detectChanges();
      });
    }, 3500);
  }

  // ── Helpers ───────────────────────────────────────────────────────────
  formatDate(date: string | undefined): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      Pending:   'badge-pending',
      Approved:  'badge-approved',
      Rejected:  'badge-rejected',
      Cancelled: 'badge-cancelled'
    };
    return map[status] ?? '';
  }

  

    //for pagination sorting per 1 page 7 employees lang papakita niya then mapupunta yong ibang data sa another page
    // ── Pagination ─────────────────────────────────────────────────────────
  
  get totalPages(): number {
    return Math.ceil(this.filteredItems.length / this.itemsPerPage);
  }
  
  get paginatedItems(): LeaveRequestModel[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredItems.slice(start, start + this.itemsPerPage);
  }
  
  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }
  
  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.cdr.detectChanges();
  }
  
  // reset to page 1 when searching
  onSearchPage(term: string): void {
    this.searchTerm = term;
    this.currentPage = 1;
    this.cdr.markForCheck();
  }

   //getfilteritems
  get filteredItems(): LeaveRequestModel[] {
  const term = this.searchTerm.toLowerCase().trim();
  const tabFiltered = this.filteredRequests;
  if (!term) return tabFiltered;
  return tabFiltered.filter(item =>
    item.employee_FullName?.toLowerCase().includes(term) ||
    item.employee_Department?.toLowerCase().includes(term)
  );
}
}