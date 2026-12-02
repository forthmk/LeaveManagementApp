import { Component, OnInit, OnDestroy, inject, NgZone, ChangeDetectorRef, ViewEncapsulation } from '@angular/core';
import { PermissionService } from '../../services/permission/permission';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BalancesService, LeaveBalanceModel } from '../../services/balances/balances';
import { LeaveTypeService, LeaveCategoryModel, LeaveCategoryAutoAssignModel } from '../../services/leaveType/leave-type';
import { EmployeeService, EmployeeModel } from '../../services/employee/employee-service';


@Component({
  selector: 'app-balances',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './balances.html',
  styleUrl: './balances.css',
  encapsulation: ViewEncapsulation.None
})
export class Balances implements OnInit, OnDestroy {
  /** Permission checks for buttons (see Users page). */
  readonly perms = inject(PermissionService);


  myBalances: LeaveBalanceModel[]    = [];
  allBalances: LeaveBalanceModel[]   = [];
  categories: LeaveCategoryModel[]   = [];
  employees: EmployeeModel[]         = [];
  employeeId: number                 = 0;
  currentYear: number                = new Date().getFullYear();
  isLoading: boolean                 = false;

  // session
  session: any;

  // ── Search / Filter / Pagination ──────────────────────────────────
  searchTerm    = '';
  selectedDept  = '';
  currentPage   = 1;
  itemsPerPage  = 7;

  departments = ['PMO', 'FEC/IC', 'iTeller', 'WEB', 'MOBILE', 'QA'];

  // ── Assign Balance Modal ──────────────────────────────────────────
  showAssignModal    = false;
  isAssigning        = false;
  isAutoCalculating  = false;
  assignDept         = '';   // department filter inside the modal
  assignEmployeeId   = 0;
  assignCategoryId   = 0;
  assignCredits      = 0;
  assignYear         = new Date().getFullYear();
  assignError        = '';
  autoAssignResults: LeaveCategoryAutoAssignModel[] = [];



  toastVisible = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimer: any = null;

  private ngZone = inject(NgZone);

  constructor(
    private balancesService: BalancesService,
    private leaveTypeService: LeaveTypeService,
    private employeeService: EmployeeService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void { this.loadSession(); }
  ngOnDestroy(): void { if (this.toastTimer) clearTimeout(this.toastTimer); }

  notify(message: string, type: 'success' | 'error') {
    if (this.toastTimer) { clearTimeout(this.toastTimer); this.toastTimer = null; }
    this.toastMessage = message; this.toastType = type; this.toastVisible = true;
    this.cdr.detectChanges();
    this.toastTimer = window.setTimeout(() => {
      this.ngZone.run(() => { this.toastVisible = false; this.toastTimer = null; this.cdr.detectChanges(); });
    }, 3500);
  }

  loadSession(): void {
    this.employeeService.checkSession().subscribe({
      next: (session) => {
        this.ngZone.run(() => {
          this.session    = session;
          this.employeeId = Number(session.employee_Id);
          this.loadMyBalances();
          this.loadAllBalances();
          this.loadCategories();
          this.loadEmployees();
        });
      },
      error: () => this.ngZone.run(() => this.notify('Session expired.', 'error'))
    });
  }

  loadCategories(): void {
    this.leaveTypeService.getAllCategories().subscribe({
      next: (res) => {
        this.ngZone.run(() => {
          this.categories = res.filter(c => c.leaveCategory_Status === 'Active');
          this.cdr.detectChanges();
        });
      }
    });
  }

  loadEmployees(): void {
    this.employeeService.getEmployees().subscribe({
      next: (res) => {
        this.ngZone.run(() => {
          this.employees = res.filter(e => e.employee_Status === 'Active');
          this.cdr.detectChanges();
        });
      }
    });
  }

  // ── Assign Balance Modal ──────────────────────────────────────────
  openAssignModal(): void {
    this.assignDept        = '';
    this.assignEmployeeId  = 0;
    this.assignCategoryId  = 0;
    this.assignCredits     = 0;
    this.assignYear        = this.currentYear;
    this.assignError       = '';
    this.autoAssignResults = [];
    this.showAssignModal   = true;
  }

  closeAssignModal(): void {
    this.showAssignModal   = false;
    this.assignDept        = '';
    this.assignError       = '';
    this.autoAssignResults = [];
  }

  // When department changes in modal, reset employee selection
  onAssignDeptChange(): void {
    this.assignEmployeeId  = 0;
    this.assignCategoryId  = 0;
    this.assignCredits     = 0;
    this.autoAssignResults = [];
    this.assignError       = '';
  }

  // Employees filtered by selected department inside the modal
  get filteredAssignEmployees(): EmployeeModel[] {
    if (!this.assignDept) return this.employees;
    return this.employees.filter(e => e.employee_Department === this.assignDept);
  }

  onAssignEmployeeChange(): void {
    this.autoAssignResults = [];
    this.assignCategoryId  = 0;
    this.assignCredits     = 0;
    this.assignError       = '';

    const emp = this.employees.find(e => e.employee_Id === this.assignEmployeeId);
    if (!emp?.employee_JoiningDate) return;

    this.isAutoCalculating = true;
    this.leaveTypeService.getAutoAssignCredits(
      new Date(emp.employee_JoiningDate).toISOString().split('T')[0]
    ).subscribe({
      next: (results) => {
        this.ngZone.run(() => {
          this.autoAssignResults = results;
          this.isAutoCalculating = false;
          this.cdr.detectChanges();
        });
      },
      error: () => {
        this.ngZone.run(() => {
          this.isAutoCalculating = false;
          this.cdr.detectChanges();
        });
      }
    });
  }

  onAssignCategoryChange(): void {
    this.assignCredits = 0;
    if (!this.assignCategoryId || this.autoAssignResults.length === 0) return;
    const match = this.autoAssignResults.find(r => r.leaveCategory_Id === this.assignCategoryId);
    if (match) this.assignCredits = match.auto_Credits;
  }

  get assignProbationInfo(): LeaveCategoryAutoAssignModel | null {
    return this.autoAssignResults[0] ?? null;
  }

  submitAssign(): void {
    if (!this.assignEmployeeId) { this.assignError = 'Please select an employee.'; return; }
    if (!this.assignCategoryId) { this.assignError = 'Please select a leave type.'; return; }
    if (!this.assignCredits || this.assignCredits <= 0) { this.assignError = 'Credits must be greater than 0.'; return; }

    this.isAssigning = true;
    this.assignError = '';

    this.balancesService.create({
      employee_Id:               this.assignEmployeeId,
      leaveCategory_Id:          this.assignCategoryId,
      leaveBalance_Year:         this.assignYear,
      leaveBalance_TotalCredits: this.assignCredits
    }).subscribe({
      next: () => {
        this.ngZone.run(() => {
          this.isAssigning     = false;
          this.showAssignModal = false;
          this.notify('Leave balance assigned successfully!', 'success');
          this.loadAllBalances();
          this.loadMyBalances();
          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        this.ngZone.run(() => {
          this.isAssigning = false;
          this.assignError = err?.error?.message ?? 'Failed to assign balance.';
          this.cdr.detectChanges();
        });
      }
    });
  }

  loadMyBalances(): void {
    this.balancesService.getByEmployee(this.employeeId).subscribe({
      next: (data) => {
        this.ngZone.run(() => {
          this.myBalances = data.map(b => ({
            ...b,
            leaveBalance_Remaining: b.leaveBalance_TotalCredits - b.leaveBalance_UsedDays
          }));
          this.cdr.detectChanges();
        });
      },
      error: () => this.ngZone.run(() => this.notify('Failed to load balances.', 'error'))
    });
  }

  loadAllBalances(): void {
    this.balancesService.getAll().subscribe({
      next: (data) => {
        this.ngZone.run(() => {
          this.allBalances = data.map(b => ({
            ...b,
            leaveBalance_Remaining: b.leaveBalance_TotalCredits - b.leaveBalance_UsedDays
          }));
          this.cdr.detectChanges();
        });
      },
      error: () => this.ngZone.run(() => this.notify('Failed to load all balances.', 'error'))
    });
  }

  get myBalancesByCategory(): LeaveBalanceModel[] {
    return this.myBalances.filter(b => b.leaveBalance_Year === this.currentYear);
  }

  getUsagePercent(balance: LeaveBalanceModel): number {
    if (!balance.leaveBalance_TotalCredits) return 0;
    return Math.min(100, (balance.leaveBalance_UsedDays / balance.leaveBalance_TotalCredits) * 100);
  }

  getBarColor(index: number): string {
    const colors = ['var(--primary)', '#EF9F27', '#D4537E', '#534AB7', '#3B6D11', '#A32D2D'];
    return colors[index % colors.length];
  }

  // ── All balances grouped by employee ─────────────────────────────
  get groupedEmployeeBalances(): { employeeId: number; employeeName: string; department: string; balances: LeaveBalanceModel[] }[] {
    const map = new Map<number, LeaveBalanceModel[]>();

    this.allBalances
      .filter(b => b.leaveBalance_Year === this.currentYear)
      .forEach(b => {
        if (!map.has(b.employee_Id)) map.set(b.employee_Id, []);
        map.get(b.employee_Id)!.push(b);
      });

    let grouped = Array.from(map.entries()).map(([employeeId, balances]) => {
      const emp = this.employees.find(e => e.employee_Id === employeeId);
      return {
        employeeId,
        employeeName: emp?.employee_FullName ?? `Employee #${employeeId}`,
        department:   emp?.employee_Department ?? '',
        balances
      };
    });

    // Role filter
    if (!this.perms.can('leaveBalances', 'Add')) {
      grouped = grouped.filter(g => g.employeeId === this.employeeId);
    } else if (this.session?.role === 'Approver') {
      grouped = grouped.filter(g => g.department === this.session?.employee_Department);
    }

    return grouped;
  }

  // ── Search + Department filter on top of groupedEmployeeBalances ──
  get filteredGroups(): typeof this.groupedEmployeeBalances {
    const term = this.searchTerm.toLowerCase().trim();
    return this.groupedEmployeeBalances.filter(g => {
      const matchName = !term || g.employeeName.toLowerCase().includes(term);
      const matchDept = !this.selectedDept || g.department === this.selectedDept;
      return matchName && matchDept;
    });
  }

  // ── Pagination ────────────────────────────────────────────────────
  get totalPages(): number {
    return Math.ceil(this.filteredGroups.length / this.itemsPerPage);
  }

  get paginatedGroups(): typeof this.groupedEmployeeBalances {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredGroups.slice(start, start + this.itemsPerPage);
  }

  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.cdr.detectChanges();
  }

  onSearch(term: string): void {
    this.searchTerm  = term;
    this.currentPage = 1;
    this.cdr.markForCheck();
  }

  onDeptFilter(dept: string): void {
    this.selectedDept = dept;
    this.currentPage  = 1;
    this.cdr.markForCheck();
  }

  getBalanceForCategory(balances: LeaveBalanceModel[], categoryId: number): LeaveBalanceModel | undefined {
    return balances.find(b => b.leaveCategory_Id === categoryId);
  }

  
}