import { Component, OnInit, ViewEncapsulation, ChangeDetectorRef, inject } from '@angular/core';
import { PermissionService } from '../../services/permission/permission';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LeaveTypeService,
  LeaveCategoryModel,
  LeaveCategoryAutoAssignModel
} from '../../services/leaveType/leave-type';

@Component({
  selector: 'app-leave-type',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './leave-type.html',
  styleUrl: './leave-type.css',
  encapsulation: ViewEncapsulation.None
})
export class LeaveType implements OnInit {
  /** Permission checks for buttons (see Users page). */
  readonly perms = inject(PermissionService);


  categories: LeaveCategoryModel[] = [];
  selectedCategory: LeaveCategoryModel = this.emptyCategory();

  showForm      = false;
  isEditing     = false;
  isLoading     = false;
  isLoadingTable = false;

  successMessage = '';
  errorMessage   = '';

  showConfirmModal       = false;
  selectedToggleCategory!: LeaveCategoryModel;
  pendingStatus          = '';

  // ── Auto-assign preview ──────────────────────────────────────────────
  showAutoAssignModal   = false;
  autoAssignJoiningDate = '';
  autoAssignResults: LeaveCategoryAutoAssignModel[] = [];
  isLoadingAutoAssign   = false;
  autoAssignError       = '';
  probationInfo: { isOnProbation: boolean; monthsWorked: number; yearsWorked: number } | null = null;

  constructor(private leaveTypeService: LeaveTypeService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {this.loadCategories(); }

  // ── LOAD ─────────────────────────────────────────────────────────────
  loadCategories(): void {
    this.isLoadingTable = true;
    this.leaveTypeService.getAllCategories().subscribe({
      next: (res) => {
        this.categories = res;
        this.isLoadingTable = false;
        this.cdr.detectChanges()
       },
      error: () => {
        this.errorMessage = 'Failed to load categories.';
        this.isLoadingTable = false;
        this.cdr.detectChanges();    
      }
    });
  }

  // ── ADD / EDIT ────────────────────────────────────────────────────────
  openAddForm(): void {
    this.selectedCategory = this.emptyCategory();
    this.isEditing = false;
    this.showForm  = true;
    this.clearMessages();
  }

  openEditForm(category: LeaveCategoryModel): void {
    this.selectedCategory = JSON.parse(JSON.stringify(category));
    if (!this.selectedCategory.leaveCategory_Id)
      this.selectedCategory.leaveCategory_Id = category.leaveCategory_Id;
    this.isEditing = true;
    this.showForm  = true;
    this.clearMessages();
  }

  cancelForm(): void { this.showForm = false; this.clearMessages(); }

  // ── SAVE ──────────────────────────────────────────────────────────────
  saveCategory(): void {
    this.clearMessages();

    if (!this.selectedCategory.leaveCategory_Name?.trim()) {
      this.errorMessage = 'Leave type name is required.'; return;
    }
    if (!this.selectedCategory.leaveCategory_Code?.trim()) {
      this.errorMessage = 'Code is required.'; return;
    }
    if (this.selectedCategory.leaveCategory_Credits <= 0) {
      this.errorMessage = 'Credits must be greater than 0.'; return;
    }
    if (!this.selectedCategory.leaveCategory_CreditType) {
      this.errorMessage = 'Credit type is required.'; return;
    }

    this.isLoading = true;
    if (this.isEditing)
      this.selectedCategory.leaveCategory_Id = Number(this.selectedCategory.leaveCategory_Id);

    const action$ = this.isEditing
      ? this.leaveTypeService.updateLeaveCategory(this.selectedCategory)
      : this.leaveTypeService.createLeaveCategory(this.selectedCategory);

    action$.subscribe({
      next: () => {
        this.successMessage = this.isEditing
          ? 'Leave type updated successfully.'
          : 'Leave type created successfully.';
        this.isLoading = false;
        this.showForm  = false;
        this.loadCategories();
        this.cdr.detectChanges()
        setTimeout(()=>{
          this.successMessage = ''
          this.cdr.detectChanges();
        },2000)
      },
      error: (err) => {
        this.errorMessage = err?.error?.message ?? 'Operation failed.';
        this.isLoading = false;
        this.cdr.detectChanges()
        setTimeout(()=>{
          this.errorMessage = ''
          this.cdr.detectChanges();
        },2000)
      }
    });
  }

  // ── TOGGLE STATUS ─────────────────────────────────────────────────────
  confirmToggleStatus(cat: LeaveCategoryModel): void {
    this.selectedToggleCategory = { ...cat };
    this.pendingStatus = cat.leaveCategory_Status === 'Active' ? 'Inactive' : 'Active';
    this.showConfirmModal = true;
  }

  cancelToggle(): void { this.showConfirmModal = false; }

  toggleStatus(): void {
    this.isLoading = true;
    const updatedCategory: LeaveCategoryModel = {
      ...this.selectedToggleCategory,
      leaveCategory_Status: this.pendingStatus
    };
    updatedCategory.leaveCategory_Id = Number(updatedCategory.leaveCategory_Id);

    this.leaveTypeService.updateLeaveCategory(updatedCategory).subscribe({
      next: () => {
        this.showConfirmModal = false;
        this.isLoading = false;
        this.loadCategories();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message ?? 'Failed to update status.';
        this.isLoading = false;
        this.showConfirmModal = false;
      }
    });
  }

  // ── AUTO-ASSIGN PREVIEW (NEW) ─────────────────────────────────────────
  openAutoAssignModal(): void {
    this.autoAssignJoiningDate = '';
    this.autoAssignResults     = [];
    this.autoAssignError       = '';
    this.probationInfo         = null;
    this.showAutoAssignModal   = true;
  }

  closeAutoAssignModal(): void { this.showAutoAssignModal = false; }

  previewAutoAssign(): void {
    if (!this.autoAssignJoiningDate) {
      this.autoAssignError = 'Please enter a joining date.'; return;
    }
    this.isLoadingAutoAssign = true;
    this.autoAssignError     = '';
    this.autoAssignResults   = [];

    this.leaveTypeService.getAutoAssignCredits(this.autoAssignJoiningDate).subscribe({
      next: (res) => {
        this.autoAssignResults = res;
        if (res.length > 0) {
          this.probationInfo = {
            isOnProbation: res[0].isOnProbation,
            monthsWorked:  res[0].monthsWorked,
            yearsWorked:   res[0].yearsWorked
          };
        }
        this.isLoadingAutoAssign = false;
      },
      error: (err) => {
        this.autoAssignError     = err?.error?.message ?? 'Failed to compute credits.';
        this.isLoadingAutoAssign = false;
      }
    });
  }

  // Helper: label for special leave types (Paternity/Maternity)
  isSpecialLeave(code: string): boolean {
    return ['PL', 'ML', 'PAT', 'MAT'].includes(code.toUpperCase());
  }

  // ── HELPERS ───────────────────────────────────────────────────────────
  emptyCategory(): LeaveCategoryModel {
    return {
      leaveCategory_Id:          0,
      leaveCategory_Name:        '',
      leaveCategory_Code:        '',
      leaveCategory_Credits:     0,
      leaveCategory_CreditType:  'per year',
      leaveCategory_Status:      'Active',
      leaveCategory_RequiresTime: false
    };
  }

  clearMessages(): void { this.errorMessage = ''; this.successMessage = ''; }
}