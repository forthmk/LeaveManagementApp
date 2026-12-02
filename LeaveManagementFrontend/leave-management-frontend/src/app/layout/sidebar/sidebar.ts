import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { EmployeeService, SessionModel } from '../../services/employee/employee-service';
import { ModuleKey, PermissionAction, PermissionService } from '../../services/permission/permission';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.html',
  styleUrls: ['./sidebar.css']
})
export class Sidebar implements OnInit {

  session: SessionModel | null = null;

  constructor(
    private employeeService: EmployeeService,
    private cdr: ChangeDetectorRef,
    private permissions: PermissionService,
  ) {}

  /** Used by the template to show/hide links. */
  can(module: ModuleKey, action: PermissionAction = 'View'): boolean {
    return this.permissions.can(module, action);
  }

  ngOnInit(): void {
    this.permissions.load().subscribe(() => this.cdr.detectChanges());
    this.employeeService.checkSession().subscribe({
      next: (data) => {
        this.session = data;
        this.cdr.detectChanges();
      },
      error: () => {
        this.session = null;
        this.cdr.detectChanges();
      }
    });
  }

  // this allow na kunin yong first letter sa firstname and lastname it should be capitalizes
getInitials(name: string | undefined): string {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

  // ── Role helpers ───────────────────────────────────────────────────────
  get isAdmin():    boolean { return this.session?.employee_Role === 'Admin'; }
  get isApprover(): boolean { return this.session?.employee_Role === 'Approver'; }
  get isEmployee(): boolean { return this.session?.employee_Role === 'Employee'; }

  // Approver and Admin can see management section
  get canManage():  boolean { return this.isAdmin || this.isApprover; }
}