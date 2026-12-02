import { Component, OnInit, OnDestroy, inject, NgZone, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { PermissionService } from '../../services/permission/permission';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm, Validators } from '@angular/forms';
import { EmployeeService, EmployeeModel } from '../../services/employee/employee-service';
import { DepartmentApproverService, DepartmentApproverModel } from '../../services/DepartmentApprover/departmentapprover';

@Component({
  selector: 'app-employee',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './employee.html',
  styleUrls: ['./employee.css'],
  changeDetection: ChangeDetectionStrategy.OnPush 
})
export class Employee implements OnInit, OnDestroy {
  /** Permission checks for buttons (see Users page). */
  readonly perms = inject(PermissionService);


  employees: EmployeeModel[] = [];
  isLoading = false;

  toastVisible = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimer: any = null;

  activeTab: string = 'employees';

  showAddModal    = false;
  showEditModal   = false;
  showStatusModal = false;

  newEmployee:  EmployeeModel = this.emptyEmployee();
  editEmployee: EmployeeModel = this.emptyEmployee();

  addErrors:  Record<string, string> = {};
  editErrors: Record<string, string> = {};
  addErrorMsg  = '';
  editErrorMsg = '';

  //filter
  searchTerm: string = '';

  usernameCheckMsg  = '';
  usernameCheckEdit = '';
  isCheckingUsername     = false;
  isCheckingUsernameEdit = false;


  //for pagination etong variable na toh
  currentPage = 1;
  itemsPerPage = 7;

  statusTarget: EmployeeModel | null = null;

  deptApprovers: DepartmentApproverModel[]         = [];
  isLoadingDept: boolean                           = false;
  showDeptModal: boolean                           = false;
  showDeactivateModal: boolean                     = false;
  newDeptApprover: DepartmentApproverModel         = this.emptyDeptApprover();
  deptErrors: Record<string, string>               = {};
  deptErrorMsg: string                             = '';
  deactivateTarget: DepartmentApproverModel | null = null;

  //we yse string array to get the data in the exisinting array

  // have an error it should be static data for fiter sa create ng employee may be we can separate this in the department approvers

  departmentsApprovers: string[] = [];

  private ngZone = inject(NgZone);

  constructor(
    private employeeService: EmployeeService,
    private deptApproverService: DepartmentApproverService,
    private cdr: ChangeDetectorRef,

  ) {}

  private stopLoading() {
    Promise.resolve().then(() => { this.isLoading = false; this.cdr.detectChanges(); });
  }

  ngOnInit(): void  { 
    this.loadEmployees();
    this.loadDeptApprovers(); //add this in on init para i update nya data pag nag reload page
  }
  ngOnDestroy(): void { if (this.toastTimer) clearTimeout(this.toastTimer); }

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

  private showAddValidationError(msg: string) {
    this.addErrorMsg = msg;
    setTimeout(() => { this.addErrorMsg = ''; this.cdr.detectChanges(); }, 2500);
  }

  private showEditValidationError(msg: string) {
    this.editErrorMsg = msg;
    setTimeout(() => { this.editErrorMsg = ''; this.cdr.detectChanges(); }, 2500);
  }



  // ── Empty Models ──────────────────────────────────────────────────────
  emptyEmployee(): EmployeeModel {
    return {
      employee_FullName:     '',
      employee_Code:         '',
      employee_Department:   '',
      employee_DateOfBirth:  '',
      employee_JoiningDate:  '',
      isAdmin:               false,
      isApprover:            false,
      employee_UserName:     '',
      employee_Password:     '',
      employee_Status:       'Active',
    };
  }

  emptyDeptApprover(): DepartmentApproverModel {
    return { department_Name: '', approver_EmployeeId: 0, deptApprover_Status: 'Active' };
  }

  //this trim the first name
  // ── Helpers ───────────────────────────────────────────────────────────
  generateUsername(fullName: string): string {
    if (!fullName.trim()) return '';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].toLowerCase();
    const firstLetter = parts[0].charAt(0).toLowerCase();
    const lastName    = parts[parts.length - 1];
    return `${firstLetter}.${lastName}`;
  }
  onDeptApproverDeptChange(): void {
  this.newDeptApprover.approver_EmployeeId = 0;
}

  onFullNameInput() {
    this.newEmployee.employee_UserName = this.generateUsername(this.newEmployee.employee_FullName ?? '');
    if (this.newEmployee.employee_UserName) this.checkUsernameAdd();
    else this.usernameCheckMsg = '';
  }

  getRoleFromFlags(isAdmin: boolean, isApprover: boolean): string {
    if (isAdmin) return 'Admin';
    if (isApprover) return 'Approver';
    return 'Employee';
  }

  //this will filter approverEmplouess by the selected department
  get approverEmployees(): EmployeeModel[] {
    if(!this.newDeptApprover.department_Name){
      return this.employees.filter(e => e.isApprover || e.isAdmin)
    }
    return this.employees.filter(e => (e.isApprover || e.isAdmin) && e.employee_Status === 'Active') 
  }

  //for pagination sorting per 1 page 7 employees lang papakita niya then mapupunta yong ibang data sa another page
  // ── Pagination ─────────────────────────────────────────────────────────

get totalPages(): number {
  return Math.ceil(this.filteredItems.length / this.itemsPerPage);
}

get paginatedItems(): EmployeeModel[] {
  const start = (this.currentPage - 1) * this.itemsPerPage;
  return this.filteredItems.slice(start, start + this.itemsPerPage);
}

get pageNumbers(): number[] {
  return Array.from({ length: this.totalPages }, (_, i) => i + 1);
}

get filteredApproverEmployees(): EmployeeModel[] {
  const dept = this.newDeptApprover.department_Name;
  if (!dept) return this.approverEmployees;
  return this.approverEmployees.filter(e => e.employee_Department === dept);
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

  deptColor(dept: string): string {
    const map: Record<string, string> = {
      PMO: 'badge-pmo', 'FEC/IC': 'badge-fec',
      iTeller: 'badge-itp', WEB: 'badge-web',
      MOBILE: 'badge-mob', QA: 'badge-qa',
    };
    return map[dept ?? ''] ?? 'badge-default';
  }

  setTab(tab: string):void {
    this.activeTab = tab;
  }

  onSearch(term: string): void {
  this.searchTerm = term;
  this.cdr.markForCheck(); // ← only useful with OnPush
}

  
  //getfilter
  get filteredItems(): EmployeeModel[]{
    const term = this.searchTerm.toLowerCase();
    return this.employees.filter(item => item.employee_FullName?.toLowerCase().includes(term) || 
  item.employee_Department?.toLowerCase().includes(term))
  }



  // NEW: Format date for table display
  formatDate(dateStr: string): string {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' });
  }

  // NEW: Probation check — true if joining date < 6 months ago
  isOnProbation(joiningDateStr: string): boolean {
    if (!joiningDateStr) return false;
    const joining  = new Date(joiningDateStr);
    const today    = new Date();
    const monthsWorked =
      (today.getFullYear() - joining.getFullYear()) * 12 +
      (today.getMonth() - joining.getMonth());
    return monthsWorked < 6;
  }

  // ── Load Employees ────────────────────────────────────────────────────
  loadEmployees() {
    this.isLoading = true;
    this.employeeService.getEmployees().subscribe({
      next: (res: any) => {
        this.ngZone.run(() => { this.employees = res.data ?? res; this.stopLoading(); });
      },
      error: () => {
        this.ngZone.run(() => { this.notify('Failed to load employees.', 'error'); this.stopLoading(); });
      },
    });
  }

  // ── Add Employee ──────────────────────────────────────────────────────
  openAddModal() {
    this.newEmployee = this.emptyEmployee();
    this.addErrors = {}; this.addErrorMsg = ''; this.usernameCheckMsg = '';
    this.showAddModal = true;
  }

  closeAddModal(form?: NgForm) {
    if (form) form.resetForm();
    this.newEmployee = this.emptyEmployee();
    this.addErrors = {}; this.addErrorMsg = ''; this.usernameCheckMsg = '';
    this.showAddModal = false;
  }

  //blocks numbers while typing in real time
  onFullNameKeyPress(event: KeyboardEvent): boolean {
  const char = event.key;
  return /^[A-Za-z\s]$/.test(char);
}

  //this will hold the validation same as the letter only in full name
  validateAdd(): boolean {
    this.addErrors = {};
    if(!this.newEmployee.employee_FullName?.trim())
      this.addErrors['fullName'] = 'Full name is required'
    else if(!/^[A-Za-z\s]+$/.test(this.newEmployee.employee_FullName))
      this.addErrors ['fullName'] = 'Full name must contain letters only.'//para sa error handler
    //if (!this.newEmployee.employee_FullName?.trim())  this.addErrors['fullName']    = 'Full name is required.';
    if (!this.newEmployee.employee_Department)        this.addErrors['department']  = 'Department is required.';
    if (!this.newEmployee.employee_JoiningDate)       this.addErrors['joiningDate'] = 'Joining date is required.';
    if (!this.newEmployee.employee_UserName?.trim())  this.addErrors['userName']    = 'Username is required.';
    if (!this.newEmployee.employee_Password?.trim())  this.addErrors['password']    = 'Password is required.';
    else if ((this.newEmployee.employee_Password?.length ?? 0) < 6)
      this.addErrors['password'] = 'Password must be at least 6 characters.';
    if (Object.keys(this.addErrors).length > 0) this.showAddValidationError('Please fix the errors below.');
    return Object.keys(this.addErrors).length === 0;
  }

  submitAdd(form?: NgForm) {
    if (!this.validateAdd()) return;
    this.isLoading = true;
    const un = this.newEmployee.employee_UserName!.trim();

    this.employeeService.checkDuplicateUsername(un).subscribe({
      next: (isDuplicate: boolean) => {
        if (isDuplicate) {
          this.ngZone.run(() => {
            this.addErrors['userName'] = 'Username already taken.';
            this.usernameCheckMsg = '⚠ Username already taken.';
            this.showAddValidationError('Username is already taken.');
            this.stopLoading();
          });
          return;
        }
        this.employeeService.createEmployee(this.newEmployee).subscribe({
          next: () => {
            this.ngZone.run(() => {
              this.notify('Employee created successfully!', 'success');
              this.closeAddModal(form);
              this.loadEmployees();
              this.stopLoading();
            });
          },
          error: (err: any) => {
            this.ngZone.run(() => {
              this.notify(err?.error?.message ?? 'Failed to create employee.', 'error');
              this.stopLoading();
            });
          },
        });
      },
      error: () => {
        this.ngZone.run(() => { this.notify('Could not verify username.', 'error'); this.stopLoading(); });
      },
    });
  }

  // ── Edit Employee ─────────────────────────────────────────────────────
  openEditModal(emp: EmployeeModel) {
    this.editEmployee = {
      ...emp,
      employee_Password:    '',
      employee_DateOfBirth: emp.employee_DateOfBirth
        ? new Date(emp.employee_DateOfBirth).toISOString().split('T')[0]
        : '',
      employee_JoiningDate: emp.employee_JoiningDate
        ? new Date(emp.employee_JoiningDate).toISOString().split('T')[0]
        : '',
    };
    this.editErrors = {}; this.editErrorMsg = ''; this.usernameCheckEdit = '';
    this.showEditModal = true;
  }
  
  //Close Modal 
  closeEditModal(form?: NgForm) {
    if (form) form.resetForm();
    this.editEmployee = this.emptyEmployee();
    this.editErrors = {}; this.editErrorMsg = ''; this.usernameCheckEdit = '';
    this.showEditModal = false;
  }

  validateEdit(): boolean {
    this.editErrors = {};
    if (!this.editEmployee.employee_FullName?.trim())  this.editErrors['fullName']    = 'Full name is required.';
    if (!this.editEmployee.employee_Department)        this.editErrors['department']  = 'Department is required.';
    if (!this.editEmployee.employee_JoiningDate)       this.editErrors['joiningDate'] = 'Joining date is required.';
    if (!this.editEmployee.employee_UserName?.trim())  this.editErrors['userName']    = 'Username is required.';
    if (this.editEmployee.employee_Password && this.editEmployee.employee_Password.length < 6)
      this.editErrors['password'] = 'Password must be at least 6 characters.';
    if (Object.keys(this.editErrors).length > 0) this.showEditValidationError('Please fix the errors below.');
    return Object.keys(this.editErrors).length === 0;
  }

  submitEdit(form?: NgForm) {
    if (!this.validateEdit()) return;
    this.isLoading = true;
    const un = this.editEmployee.employee_UserName!.trim();

    this.employeeService.checkDuplicateUsername(un, this.editEmployee.employee_Id).subscribe({
      next: (isDuplicate: boolean) => {
        if (isDuplicate) {
          this.ngZone.run(() => {
            this.editErrors['userName'] = 'Username already taken.';
            this.usernameCheckEdit = '⚠ Username already taken.';
            this.showEditValidationError('Username is already taken.');
            this.stopLoading();
          });
          return;
        }
        this.employeeService.updateEmployee(this.editEmployee).subscribe({
          next: () => {
            this.ngZone.run(() => {
              this.notify('Employee updated successfully!', 'success');
              this.closeEditModal(form);
              this.loadEmployees();
              this.stopLoading();
            });
          },
          error: (err: any) => {
            this.ngZone.run(() => {
              this.notify(err?.error?.message ?? 'Failed to update employee.', 'error');
              this.stopLoading();
            });
          },
        });
      },
      error: () => {
        this.ngZone.run(() => { this.notify('Could not verify username.', 'error'); this.stopLoading(); });
      },
    });
  }

  // ── Status ────────────────────────────────────────────────────────────
  openStatusModal(emp: EmployeeModel) { this.statusTarget = emp; this.showStatusModal = true; }
  closeStatusModal() { this.showStatusModal = false; this.statusTarget = null; }

  confirmToggleStatus() {
    if (!this.statusTarget) return;
    this.isLoading = true;
    this.employeeService.deactivateEmployee(this.statusTarget.employee_Id!).subscribe({
      next: () => {
        this.ngZone.run(() => {
          this.notify('Employee status updated successfully!', 'success');
          this.closeStatusModal();
          this.loadEmployees();
          this.stopLoading();
        });
      },
      error: () => {
        this.ngZone.run(() => { this.notify('Failed to update status.', 'error'); this.stopLoading(); });
      },
    });
  }

  // ── Username Check ────────────────────────────────────────────────────
  checkUsernameAdd() {
    const un = this.newEmployee.employee_UserName?.trim() ?? '';
    if (!un) { this.usernameCheckMsg = ''; return; }
    this.isCheckingUsername = true;
    this.employeeService.checkDuplicateUsername(un).subscribe({
      next: (isDuplicate: boolean) => {
        this.usernameCheckMsg = isDuplicate ? '⚠ Username already taken.' : '✓ Username is available.';
        this.isCheckingUsername = false;
        if (isDuplicate) this.addErrors['userName'] = 'Username already taken.';
        else delete this.addErrors['userName'];
        this.cdr.detectChanges();
      },
      error: () => { this.isCheckingUsername = false; },
    });
  }

  checkUsernameEdit() {
    const un = this.editEmployee.employee_UserName?.trim() ?? '';
    if (!un) { this.usernameCheckEdit = ''; return; }
    this.isCheckingUsernameEdit = true;
    this.employeeService.checkDuplicateUsername(un, this.editEmployee.employee_Id).subscribe({
      next: (isDuplicate: boolean) => {
        this.usernameCheckEdit = isDuplicate ? '⚠ Username already taken.' : '✓ Username is available.';
        this.isCheckingUsernameEdit = false;
        if (isDuplicate) this.editErrors['userName'] = 'Username already taken.';
        else delete this.editErrors['userName'];
        this.cdr.detectChanges();
      },
      error: () => { this.isCheckingUsernameEdit = false; },
    });
  }

  // ── Department Approvers ──────────────────────────────────────────────
loadDeptApprovers(): void {
  this.isLoadingDept = true;
  this.deptApproverService.getAll().subscribe({
    next: (res) => {
      this.ngZone.run(() => {
        this.deptApprovers = res;

        // Merge DB departments with static list, remove duplicates and 'All Teams'
        const staticDepts = ['PMO', 'FEC/IC', 'iTeller', 'WEB', 'MOBILE', 'QA'];
        const dbDepts = [...new Set(res.map(d => d.department_Name))];
        this.departmentsApprovers = [...new Set([...staticDepts, ...dbDepts])];

        this.isLoadingDept = false;
        this.cdr.detectChanges();
      });
    },
    error: () => {
      this.ngZone.run(() => {
        // Fallback to static list if API fails
        this.departmentsApprovers = ['PMO', 'FEC/IC', 'iTeller', 'WEB', 'MOBILE', 'QA'];
        this.notify('Failed to load department approvers.', 'error');
        this.isLoadingDept = false;
      });
    }
  });
}

  openDeptModal(): void {
    this.newDeptApprover = this.emptyDeptApprover();
    this.deptErrors = {}; this.deptErrorMsg = '';
    this.showDeptModal = true;

    console.log('departmentsApprovers:', this.departmentsApprovers);
  console.log('employees:', this.employees);
  }

  closeDeptModal(): void {
    this.showDeptModal = false;
    this.newDeptApprover = this.emptyDeptApprover();
    this.deptErrors = {}; this.deptErrorMsg = '';
  }

  submitDeptApprover(): void {
    this.deptErrors = {};
    if (!this.newDeptApprover.department_Name)
      this.deptErrors['dept'] = 'Department is required.';
    if (!this.newDeptApprover.approver_EmployeeId || this.newDeptApprover.approver_EmployeeId <= 0)
      this.deptErrors['approver'] = 'Approver is required.';
    if (Object.keys(this.deptErrors).length > 0) return;

    this.isLoading = true;
    this.deptApproverService.create(this.newDeptApprover).subscribe({
      next: () => {
        this.ngZone.run(() => {
          this.notify('Department approver added successfully!', 'success');
          this.closeDeptModal();
          this.loadDeptApprovers();
          this.stopLoading();
        });
      },
      error: (err: any) => {
        this.ngZone.run(() => {
          this.notify(err?.error?.message ?? 'Failed to add.', 'error');
          this.stopLoading();
        });
      }
    });
  }

  openDeactivateModal(da: DepartmentApproverModel): void {
    this.deactivateTarget = da;
    this.showDeactivateModal = true;
  }

  closeDeactivateModal(): void {
    this.showDeactivateModal = false;
    this.deactivateTarget = null;
  }

  confirmDeactivate(): void {
    if (!this.deactivateTarget) return;
    this.isLoading = true;
    this.deptApproverService.deactivate(this.deactivateTarget.deptApprover_Id!).subscribe({
      next: () => {
        this.ngZone.run(() => {
          this.notify('Department approver deactivated.', 'success');
          this.closeDeactivateModal();
          this.loadDeptApprovers();
          this.stopLoading();
        });
      },
      error: () => {
        this.ngZone.run(() => { this.notify('Failed to deactivate.', 'error'); this.stopLoading(); });
      }
    });
  }
}