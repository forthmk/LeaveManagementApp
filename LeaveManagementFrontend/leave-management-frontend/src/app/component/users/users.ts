import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import {
  ModuleInfo, ModulePermission, PermissionService, UserListItem, UserPermissions, actionField,
} from '../../services/permission/permission';

type SortKey = 'name' | 'username' | 'status' | 'date';

interface EditableModule {
  info: ModuleInfo;
  perm: ModulePermission;
  locked: boolean;      // cannot be changed for this user
  lockReason?: string;
}

// Friendlier names for some actions in the dialog
const ACTION_LABELS: Record<string, Record<string, string>> = {
  leaveBalances: { Add: 'Assign credits' },
  myRequests:    { Add: 'File leave', Cancel: 'Cancel leave' },
  employees:     { Delete: 'Deactivate' },
  leaveTypes:    { Delete: 'Deactivate' },
};

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './users.html',
  styleUrls: ['./users.css'],
})
export class UsersComponent implements OnInit {
  // ── Users table ────────────────────────────────────────────────
  users = signal<UserListItem[]>([]);
  modules = signal<ModuleInfo[]>([]);
  isLoading = signal(true);
  search = signal('');
  sortKey = signal<SortKey>('name');
  sortAsc = signal(true);

  filteredUsers = computed(() => {
    const q = this.search().trim().toLowerCase();
    const key = this.sortKey();
    const dir = this.sortAsc() ? 1 : -1;
    const value = (u: UserListItem): string | number => {
      switch (key) {
        case 'username': return u.employee_UserName.toLowerCase();
        case 'status':   return u.employee_Status.toLowerCase();
        case 'date':     return u.createdAt ? new Date(u.createdAt).getTime() : 0;
        default:         return u.employee_FullName.toLowerCase();
      }
    };
    return this.users()
      .filter(u => !q ||
        u.employee_FullName.toLowerCase().includes(q) ||
        u.employee_UserName.toLowerCase().includes(q) ||
        (u.employee_Department ?? '').toLowerCase().includes(q) ||
        roleLabel(u).toLowerCase().includes(q))
      .sort((a, b) => (value(a) > value(b) ? 1 : value(a) < value(b) ? -1 : 0) * dir);
  });

  // ── Grant Permission dialog ────────────────────────────────────
  dialogOpen = signal(false);
  dialogLoading = signal(false);
  saving = signal(false);
  selected = signal<UserPermissions | null>(null);
  editModules = signal<EditableModule[]>([]);
  moduleSearch = signal('');
  dialogError = signal('');

  visibleModules = computed(() => {
    const q = this.moduleSearch().trim().toLowerCase();
    return this.editModules().filter(m => !q ||
      m.info.module_Name.toLowerCase().includes(q) ||
      (m.info.module_Description ?? '').toLowerCase().includes(q) ||
      m.info.actions.some(a => a.toLowerCase().includes(q)));
  });

  toast = signal<{ message: string; type: 'success' | 'error' } | null>(null);
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(public permissions: PermissionService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading.set(true);
    forkJoin({ users: this.permissions.getUsers(), modules: this.permissions.getModules() }).subscribe({
      next: ({ users, modules }) => {
        this.users.set(users);
        this.modules.set(modules);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.showToast(err?.error?.message ?? 'Failed to load users.', 'error');
      },
    });
  }

  setSort(key: SortKey): void {
    if (this.sortKey() === key) this.sortAsc.set(!this.sortAsc());
    else { this.sortKey.set(key); this.sortAsc.set(true); }
  }

  sortIcon(key: SortKey): string {
    if (this.sortKey() !== key) return '↕';
    return this.sortAsc() ? '↑' : '↓';
  }

  // ── helpers used by the template ───────────────────────────────
  roleLabel = roleLabel;

  initials(name: string): string {
    const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  accessLabel(u: UserListItem): string {
    if (u.isAdmin) return 'Full access';
    return u.hasCustomPermissions ? 'Custom' : 'Role default';
  }

  formatDate(value?: string): string {
    if (!value) return '—';
    const d = new Date(value);
    return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  actionLabel(moduleKey: string, action: string): string {
    return ACTION_LABELS[moduleKey]?.[action] ?? action;
  }

  hasAction(m: EditableModule, action: string): boolean {
    return !!m.perm[actionField(action)];
  }

  /** Modules that only have "View" just show the Grant Access box. */
  showActions(m: EditableModule): boolean {
    return !(m.info.actions.length === 1 && m.info.actions[0] === 'View');
  }

  // ── Dialog ─────────────────────────────────────────────────────
  openEdit(user: UserListItem): void {
    this.dialogOpen.set(true);
    this.dialogLoading.set(true);
    this.dialogError.set('');
    this.moduleSearch.set('');
    this.selected.set(null);
    this.editModules.set([]);

    this.permissions.getUserPermissions(user.employee_Id).subscribe({
      next: (data) => {
        this.selected.set(data);
        this.editModules.set(this.modules().map(info => {
          const found = data.permissions.find(p => p.module_Key === info.module_Key);
          const perm: ModulePermission = { ...emptyPermission(info.module_Key), ...(found ?? {}) };
          const needsApprover = info.module_RequiresApprover && !data.isAdmin && !data.isApprover;
          return {
            info,
            perm,
            locked: !data.isEditable || needsApprover,
            lockReason: needsApprover ? 'Needs the Approver or Admin role (set it in Employees).' : undefined,
          };
        }));
        this.dialogLoading.set(false);
      },
      error: (err) => {
        this.dialogLoading.set(false);
        this.dialogError.set(err?.error?.message ?? 'Failed to load permissions.');
      },
    });
  }

  closeDialog(): void {
    if (this.saving()) return;
    this.dialogOpen.set(false);
  }

  toggleAccess(m: EditableModule, checked: boolean): void {
    if (m.locked) return;
    const perm: ModulePermission = { ...emptyPermission(m.info.module_Key), can_Access: checked };
    // Granting access turns on every action; untick the ones you don't want.
    if (checked) m.info.actions.forEach(a => ((perm as any)[actionField(a)] = true));
    this.replace(m, perm);
  }

  toggleAction(m: EditableModule, action: string, checked: boolean): void {
    if (m.locked || !m.perm.can_Access || action === 'View') return;
    this.replace(m, { ...m.perm, [actionField(action)]: checked });
  }

  private replace(m: EditableModule, perm: ModulePermission): void {
    this.editModules.set(this.editModules().map(x => (x === m ? { ...x, perm } : x)));
  }

  save(): void {
    const user = this.selected();
    if (!user || !user.isEditable) return;
    this.saving.set(true);
    this.dialogError.set('');
    const payload = this.editModules().map(m => m.perm);
    this.permissions.saveUserPermissions(user.employee_Id, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.dialogOpen.set(false);
        this.markCustom(user.employee_Id, true);
        this.showToast(`Permissions saved for ${user.employee_FullName}.`, 'success');
      },
      error: (err) => {
        this.saving.set(false);
        this.dialogError.set(err?.error?.message ?? 'Failed to save permissions.');
      },
    });
  }

  resetToDefaults(): void {
    const user = this.selected();
    if (!user || !user.isEditable) return;
    this.saving.set(true);
    this.dialogError.set('');
    this.permissions.resetUserPermissions(user.employee_Id).subscribe({
      next: () => {
        this.saving.set(false);
        this.dialogOpen.set(false);
        this.markCustom(user.employee_Id, false);
        this.showToast(`${user.employee_FullName} is back to the default permissions for their role.`, 'success');
      },
      error: (err) => {
        this.saving.set(false);
        this.dialogError.set(err?.error?.message ?? 'Failed to reset permissions.');
      },
    });
  }

  private markCustom(employeeId: number, custom: boolean): void {
    this.users.set(this.users().map(u => (u.employee_Id === employeeId ? { ...u, hasCustomPermissions: custom } : u)));
  }

  private showToast(message: string, type: 'success' | 'error'): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toast.set({ message, type });
    this.toastTimer = setTimeout(() => this.toast.set(null), 3500);
  }
}

function roleLabel(u: { isAdmin: boolean; isApprover: boolean; employee_Role?: string }): string {
  if (u.isAdmin) return 'Administrator';
  if (u.isApprover) return 'Approver';
  return u.employee_Role || 'Employee';
}

function emptyPermission(moduleKey: string): ModulePermission {
  return {
    module_Key: moduleKey, can_Access: false, can_View: false, can_Add: false, can_Edit: false,
    can_Delete: false, can_Approve: false, can_Reject: false, can_Export: false, can_Cancel: false,
  };
}
