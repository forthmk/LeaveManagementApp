import { Component, OnInit, NgZone, ChangeDetectorRef, inject } from '@angular/core';
import { PermissionService } from '../../services/permission/permission';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmployeeService } from '../../services/employee/employee-service';
import {
  ReportsService,
  ReportSummaryModel,
  ReportByTypeModel,
  ReportByDepartmentModel,
  ReportDetailModel
} from '../../services/reports/reports';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reports.html',
  styleUrls: ['./reports.css']
})
export class Reports implements OnInit {
  /** Permission checks for buttons (see Users page). */
  readonly perms = inject(PermissionService);


  isLoading = false;
  session: any;

  summary:      ReportSummaryModel        = { totalRequests: 0, totalApproved: 0, totalRejected: 0, totalPending: 0 };
  byType:       ReportByTypeModel[]       = [];
  byDepartment: ReportByDepartmentModel[] = [];
  detail:       ReportDetailModel[]       = [];

  selectedYear       = new Date().getFullYear();
  selectedDepartment = '';

  departments = ['PMO', 'FEC/IC', 'iTeller', 'WEB', 'MOBILE', 'QA'];

  private ngZone = inject(NgZone);

  constructor(
    private reportsService: ReportsService,
    private employeeService: EmployeeService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadSession();
  }

  loadSession(): void {
    this.employeeService.checkSession().subscribe({
      next: (session) => {
        this.ngZone.run(() => {
          this.session = session;
          this.loadAll();
        });
      },
      error: () => this.ngZone.run(() => console.log('Session expired.'))
    });
  }

  loadAll(): void {
    this.isLoading = true;
    this.loadSummary();
    this.loadByType();
    this.loadByDepartment();
    this.loadDetail();
  }

  loadSummary(): void {
    this.reportsService.getSummary(this.selectedYear).subscribe({
      next: (res) => this.ngZone.run(() => { this.summary = res; this.cdr.detectChanges(); }),
      error: () => this.ngZone.run(() => this.isLoading = false)
    });
  }

  loadByType(): void {
    this.reportsService.getByType(this.selectedYear).subscribe({
      next: (res) => this.ngZone.run(() => { this.byType = res; this.cdr.detectChanges(); }),
      error: () => {}
    });
  }

  loadByDepartment(): void {
    this.reportsService.getByDepartment(this.selectedYear).subscribe({
      next: (res) => this.ngZone.run(() => { this.byDepartment = res; this.cdr.detectChanges(); }),
      error: () => {}
    });
  }

  loadDetail(): void {
    const dept = this.selectedDepartment || undefined;
    this.reportsService.getDetail(this.selectedYear, dept).subscribe({
      next: (res) => this.ngZone.run(() => {
        this.detail = res;
        this.isLoading = false;
        this.cdr.detectChanges();
      }),
      error: () => this.ngZone.run(() => this.isLoading = false)
    });
  }

  onFilterChange(): void {
    this.loadDetail();
  }

  exportCsv(): void {
    this.reportsService.exportCsv(this.selectedYear, this.selectedDepartment || undefined);
  }

  getBarWidth(count: number): string {
    const max = Math.max(...this.byType.map(t => t.totalCount), 1);
    return `${Math.round((count / max) * 100)}%`;
  }

  getDeptBarWidth(count: number): string {
    const max = Math.max(...this.byDepartment.map(d => d.totalCount), 1);
    return `${Math.round((count / max) * 100)}%`;
  }

  getApprovalRate(): string {
    if (!this.summary.totalRequests) return '0%';
    return `${Math.round((this.summary.totalApproved / this.summary.totalRequests) * 100)}%`;
  }

  getRejectionRate(): string {
    if (!this.summary.totalRequests) return '0%';
    return `${Math.round((this.summary.totalRejected / this.summary.totalRequests) * 100)}%`;
  }

  deptBadgeClass(dept: string): string {
    const map: Record<string, string> = {
      PMO: 'team-color-pmo', 'FEC/IC': 'team-color-fec',
      iTeller: 'team-color-itp', WEB: 'team-color-web',
      MOBILE: 'team-color-mob', QA: 'team-color-qa'
    };
    return map[dept] ?? '';
  }
}