import {
  Component, OnInit, OnDestroy, inject,
  NgZone, ChangeDetectorRef, ViewEncapsulation
} from '@angular/core';
import { PermissionService } from '../../services/permission/permission';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { EmployeeService, SessionModel, EmployeeModel } from '../../services/employee/employee-service';
import { BalancesService, LeaveBalanceModel } from '../../services/balances/balances';
import { LeaveRequestService, LeaveRequestModel } from '../../services/fileLeave/file-leave';
import { ApprovalService } from '../../services/approval/approval';
import { CalendarService, CalendarModel } from '../../services/teamCalendar/team-calendar';
import { HolidayService, HolidayModel } from '../../services/holiday/holidays';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  encapsulation: ViewEncapsulation.None
})
export class Dashboard implements OnInit, OnDestroy {
  /** Permission checks for buttons (see Users page). */
  readonly perms = inject(PermissionService);


  session:    SessionModel | null = null;
  employeeId  = 0;

  //employee Role for approver
  employeeRole = '';
  



// computes once the data load
remainingVL = 0;
remainingSL = 0;

private computeStats(){
  this.remainingVL = this.getRemaining("VL");
  this.remainingSL = this.getRemaining("SL");

}

  // ── Stat cards ────────────────────────────────────────────────────
  balances:          LeaveBalanceModel[]  = [];
  recentRequests:    LeaveRequestModel[]  = [];
  isLoadingRequests  = false;
  selectedYear       = new Date().getFullYear();

  // ── Calendar — grid style ─────────────────────────────────────────
  isLoading     = false;
  selectedDept  = 'All Teams';
  departments   = ['All Teams', 'PMO', 'FEC/IC', 'iTeller', 'WEB', 'MOBILE', 'QA'];

  displayYear:  number;
  displayMonth: number;
  weekDays:     Date[] = [];

  allEmployees: EmployeeModel[]             = [];
  holidays:     HolidayModel[]              = [];
  holidayMap:   Map<string, string>         = new Map();
  leaveEntries: CalendarModel[]             = [];
  leaveMap:     Map<number, Map<string, string>> = new Map();

  // ── Pending approvals ─────────────────────────────────────────────
  pendingList:       LeaveRequestModel[]     = [];
  isLoadingApprovals = false;
  showApprovalModal  = false;
  selectedApproval:  LeaveRequestModel | null = null;
  isRejecting        = false;
  rejectReason       = '';
  actionInProgress   = false;

  // ── Toast ─────────────────────────────────────────────────────────
  toastVisible = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimer: any = null;

  private ngZone = inject(NgZone);

  constructor(
    private employeeService:     EmployeeService,
    private balancesService:     BalancesService,
    private leaveRequestService: LeaveRequestService,
    private approvalService:     ApprovalService,
    private calendarService:     CalendarService,
    private holidayService:      HolidayService,
    private router:              Router,
    private cdr:                 ChangeDetectorRef
  ) {
    const today       = new Date();
    this.displayYear  = today.getFullYear();
    this.displayMonth = today.getMonth();
    this.buildWeekDays();
  }

  ngOnInit():    void { this.loadSession(); }
  
 
  ngOnDestroy(): void { if (this.toastTimer) clearTimeout(this.toastTimer); }

  // ── Toast ──────────────────────────────────────────────────────────
  notify(message: string, type: 'success' | 'error') {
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

  //add near quickApprover or quickreject
  canActOn(req: LeaveRequestModel): boolean {
  if (this.employeeRole === 'Admin') return true;
  if (this.employeeRole === 'Approver') return req.employee_Id !== this.employeeId;
  return false;
}

  // ── Session ────────────────────────────────────────────────────────
  loadSession(): void {
    this.employeeService.checkSession().subscribe({
      next: s => this.ngZone.run(() => {
        this.session    = s;
        this.employeeId = Number(s.employee_Id);
        this.employeeRole = s.role ?? 'Employee'
        this.loadBalances();
        this.loadRecentRequests();
        this.loadAll();
        this.perms.load().subscribe(() => {
          if (this.perms.can('allRequests')) this.loadPendingApprovals();
          this.cdr.detectChanges();
        });
        this.cdr.detectChanges();
      }),
      error: () => this.ngZone.run(() => this.router.navigate(['/login']))
    });
  }

  // ── Balances ───────────────────────────────────────────────────────
  loadBalances(): void {
    this.balancesService.getByEmployee(this.employeeId).subscribe({
      next: data => this.ngZone.run(() => { this.balances = data; this.cdr.detectChanges(); }),
      error: () => {}
    });
  }

  getBalance(code: string): LeaveBalanceModel | undefined {
    return this.balances.find(b =>
      b.leaveCategory_Code?.toUpperCase() === code.toUpperCase() &&
      b.leaveBalance_Year === new Date().getFullYear()
    );
  }

  getRemaining(code: string): number {
    const b = this.getBalance(code);
    if (!b) return 0;
    return b.leaveBalance_Remaining ?? (b.leaveBalance_TotalCredits - b.leaveBalance_UsedDays);
  }

  getTotal(code: string):    number { return this.getBalance(code)?.leaveBalance_TotalCredits ?? 0; }
  getPendingCount():  number { return this.recentRequests.filter(r => r.leaveRequest_Status === 'Pending').length; }
  getApprovedCount(): number { return this.recentRequests.filter(r => r.leaveRequest_Status === 'Approved').length; }

  // ── Recent Requests ────────────────────────────────────────────────
  loadRecentRequests(): void {
    this.isLoadingRequests = true;
    this.leaveRequestService.getByEmployee(this.employeeId).subscribe({
      next: data => this.ngZone.run(() => {
        this.recentRequests    = data
          .sort((a, b) =>
            new Date(b.leaveRequest_FiledOn ?? b.leaveRequest_DateFrom).getTime() -
            new Date(a.leaveRequest_FiledOn ?? a.leaveRequest_DateFrom).getTime()
          )
          .slice(0, 3);
        this.isLoadingRequests = false;
        this.cdr.detectChanges();
      }),
      error: () => this.ngZone.run(() => { this.isLoadingRequests = false; })
    });
  }

  // ── Calendar — load employees, holidays, leave in parallel ─────────
  loadAll(): void {
    this.isLoading = true;
    let done = 0;
    const check = () => {
      if (++done === 3) { this.isLoading = false; this.buildMaps(); this.cdr.detectChanges(); }
    };

    this.employeeService.getEmployees().subscribe({
      next: d => { this.allEmployees = d; check(); },
      error: ()  => check()
    });

    this.holidayService.getAll().subscribe({
      next: d => { this.holidays = d; check(); },
      error: ()  => check()
    });

    this.calendarService.getAll().subscribe({
      next: d => { this.leaveEntries = d; check(); },
      error: ()  => check()
    });
  }

  loadLeaveData(): void {
    this.calendarService.getAll().subscribe({
      next: d => { this.leaveEntries = d; this.buildMaps(); this.cdr.detectChanges(); },
      error: ()  => {}
    });
  }

  // ── Build lookup maps ──────────────────────────────────────────────
  buildMaps(): void {
    this.holidayMap = new Map();
    this.holidays.forEach(h => this.holidayMap.set(this.toDateKey(new Date(h.holiday_Date)), h.holiday_Name));

    this.leaveMap = new Map();
    this.leaveEntries.forEach(entry => {
      if (!entry.employee_Id || !entry.calendar_DateFrom || !entry.calendar_DateTo) return;
      if (!this.leaveMap.has(entry.employee_Id)) this.leaveMap.set(entry.employee_Id, new Map());
      const empLeaves = this.leaveMap.get(entry.employee_Id)!;
      const from = new Date(entry.calendar_DateFrom);
      const to   = new Date(entry.calendar_DateTo);
      for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
        empLeaves.set(this.toDateKey(new Date(d)), entry.calendar_Title ?? 'VL');
      }
    });
  }

  // ── Build all weekdays (Mon–Fri only) for the current month ──────
  buildWeekDays(): void {
    const year  = this.displayYear;
    const month = this.displayMonth;
    const total = new Date(year, month + 1, 0).getDate();
    this.weekDays = [];
    for (let d = 1; d <= total; d++) {
      const date = new Date(year, month, d);
      const day  = date.getDay();
      if (day !== 0 && day !== 6) {   // skip Saturday (6) and Sunday (0)
        this.weekDays.push(date);
      }
    }
  }

  prevMonth(): void {
    if (this.displayMonth === 0) { this.displayMonth = 11; this.displayYear--; }
    else this.displayMonth--;
    this.buildWeekDays();
    this.loadLeaveData();
  }

  nextMonth(): void {
    if (this.displayMonth === 11) { this.displayMonth = 0; this.displayYear++; }
    else this.displayMonth++;
    this.buildWeekDays();
    this.loadLeaveData();
  }

  get monthLabel(): string {
    return new Date(this.displayYear, this.displayMonth, 1)
      .toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }

  // ── Cell helpers ───────────────────────────────────────────────────
  toDateKey(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  isWeekend(d: Date): boolean   { return d.getDay() === 0 || d.getDay() === 6; }
  isToday(d: Date): boolean {
    const t = new Date();
    return d.getDate() === t.getDate() && d.getMonth() === t.getMonth() && d.getFullYear() === t.getFullYear();
  }
  isHoliday(d: Date): boolean    { return this.holidayMap.has(this.toDateKey(d)); }
  getHolidayName(d: Date): string { return this.holidayMap.get(this.toDateKey(d)) ?? ''; }

  getLeaveCode(emp: EmployeeModel, d: Date): string {
    if (!emp.employee_Id) return '';
    return this.leaveMap.get(emp.employee_Id)?.get(this.toDateKey(d)) ?? '';
  }

  getCellClass(emp: EmployeeModel, d: Date): string {
    if (this.isHoliday(d)) return 'holiday';
    if (this.isWeekend(d)) return 'weekend';
    const code = this.getLeaveCode(emp, d).toUpperCase();
    if (code.includes('VL')) return 'vl';
    if (code.includes('SL')) return 'sl';
    if (code.includes('EL')) return 'el';
    if (code.includes('PL') || code.includes('ML')) return 'pl';
    if (code) return 'abs';
    return '';
  }

  getCellText(emp: EmployeeModel, d: Date): string {
    if (this.isHoliday(d)) return 'HOL';
    return this.getLeaveCode(emp, d) || '';
  }

  isOnProbation(joiningDate?: string): boolean {
    if (!joiningDate) return false;
    const j      = new Date(joiningDate);
    const today  = new Date();
    const months = (today.getFullYear() - j.getFullYear()) * 12 + (today.getMonth() - j.getMonth());
    return months < 6;
  }

  formatJoiningDate(joiningDate?: string): string {
    if (!joiningDate) return '';
    return new Date(joiningDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  }

  get filteredEmployees(): EmployeeModel[] {
    const active = this.allEmployees.filter(e => e.employee_Status === 'Active');
    if (this.selectedDept === 'All Teams') return active;
    return active.filter(e => e.employee_Department === this.selectedDept);
  }

  deptColor(dept: string): string {
    const map: Record<string, string> = {
      PMO: '#0369a1', 'FEC/IC': '#9d174d', iTeller: '#92400e',
      WEB: '#5b21b6', MOBILE: '#065f46',   QA: '#9a3412',
    };
    return map[dept ?? ''] ?? '#374151';
  }

  deptBg(dept: string): string {
    const map: Record<string, string> = {
      PMO: '#e0f2fe', 'FEC/IC': '#fce7f3', iTeller: '#fef3c7',
      WEB: '#ede9fe', MOBILE: '#d1fae5',   QA: '#ffedd5',
    };
    return map[dept ?? ''] ?? '#f3f4f6';
  }

  // ── Pending Approvals ──────────────────────────────────────────────
loadPendingApprovals(): void {
  this.isLoadingApprovals = true;
  this.leaveRequestService.getByDepartment(this.employeeId).subscribe({
    next: data => this.ngZone.run(() => {
      this.pendingList = data.filter(r => r.leaveRequest_Status === 'Pending');
      Promise.resolve().then(() => {
        this.isLoadingApprovals = false;
        this.cdr.detectChanges();
      });
    }),
    error: () => this.ngZone.run(() => {
      Promise.resolve().then(() => {
        this.isLoadingApprovals = false;
        this.cdr.detectChanges();
      });
    })
  });
}

  openApprovalModal(approval: LeaveRequestModel): void {
    this.selectedApproval  = approval;
    this.rejectReason      = '';
    this.isRejecting       = false;
    this.showApprovalModal = true;
    this.cdr.detectChanges();
  }

  closeApprovalModal(): void {
    if (this.actionInProgress) return;
    this.showApprovalModal = false;
    this.selectedApproval  = null;
    this.isRejecting       = false;
    this.rejectReason      = '';
    this.cdr.detectChanges();
  }

  quickApprove(approval: LeaveRequestModel, event: Event): void {
    event.stopPropagation();
    this.doApprove(approval);
  }

  quickReject(approval: LeaveRequestModel, event: Event): void {
    event.stopPropagation();
    this.openApprovalModal(approval);
    this.isRejecting = true;
  }

  doApprove(approval: LeaveRequestModel): void {
    this.actionInProgress = true;
    this.leaveRequestService.approve(approval.leaveRequest_Id!, this.employeeId).subscribe({
      next: () => this.ngZone.run(() => {
        this.calendarService.create(approval.leaveRequest_Id!).subscribe({
          next: () => this.loadLeaveData(),
          error: err => console.error('Failed to create calendar entry', err)
        });
        this.pendingList = this.pendingList.filter(a => a.leaveRequest_Id !== approval.leaveRequest_Id);
        this.notify('Leave request approved.', 'success');
        this.closeApprovalModal();
        this.actionInProgress = false;
        this.cdr.detectChanges();
      }),
      error: err => this.ngZone.run(() => {
        this.notify(err?.error?.message ?? 'Failed to approve.', 'error');
        this.actionInProgress = false;
        this.cdr.detectChanges();
      })
    });
  }

  doReject(): void {
    if (!this.selectedApproval || !this.rejectReason.trim()) return;
    this.actionInProgress = true;
    this.leaveRequestService.reject(
      this.selectedApproval.leaveRequest_Id!,
      this.employeeId,
      this.rejectReason.trim()
    ).subscribe({
      next: () => this.ngZone.run(() => {
        this.pendingList = this.pendingList.filter(a => a.leaveRequest_Id !== this.selectedApproval!.leaveRequest_Id);
        this.notify('Leave request rejected.', 'success');
        this.closeApprovalModal();
        this.actionInProgress = false;
        this.cdr.detectChanges();
      }),
      error: err => this.ngZone.run(() => {
        this.notify(err?.error?.message ?? 'Failed to reject.', 'error');
        this.actionInProgress = false;
        this.cdr.detectChanges();
      })
    });
  }

  // ── Misc helpers ───────────────────────────────────────────────────
  getInitials(name: string = ''): string {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  }

  formatDate(date: string | undefined): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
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

  goToMyRequests(): void { this.router.navigate(['/my-requests']); }
}