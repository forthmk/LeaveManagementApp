import { Component, OnInit, OnDestroy, ViewChild, ElementRef, ChangeDetectorRef, inject } from '@angular/core';
import { PermissionService } from '../../services/permission/permission';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HolidayService, HolidayModel } from '../../services/holiday/holidays';

interface CsvRow extends HolidayModel {
  error?: string;
}

@Component({
  selector: 'app-holidays',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './holidays.html',
  styleUrls: ['./holidays.css']
})
export class HolidaysComponent implements OnInit, OnDestroy {
  /** Permission checks for buttons (see Users page). */
  readonly perms = inject(PermissionService);


  @ViewChild('csvFileInput') csvFileInput!: ElementRef<HTMLInputElement>;

  holidays: HolidayModel[] = [];
  isLoading  = false;
  isSaving   = false;
  isDeleting = false;

  showAddEditModal = false;
  isEditMode       = false;
  form: HolidayModel = this.emptyForm();

  showDeleteConfirm = false;
  pendingDeleteId: number | null = null;

  toast: { type: 'success' | 'error'; message: string } | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  showImportModal  = false;
  isImporting      = false;
  importError      = '';
  csvPreviewRows: CsvRow[] = [];
  csvAllRows:     CsvRow[] = [];
  csvTotalRows    = 0;

  constructor(private holidayService: HolidayService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void  { this.loadHolidays(); }
  ngOnDestroy(): void { if (this.toastTimer) clearTimeout(this.toastTimer); }

  // ── Load ───────────────────────────────────────────────────────────────
  loadHolidays(): void {
    this.isLoading = true;
    this.holidayService.getAll().subscribe({
      next: data => {
        this.holidays = data;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.showToast('error', 'Failed to load holidays.');
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // ── Add / Edit ─────────────────────────────────────────────────────────
  openAddModal(): void { this.isEditMode = false; this.form = this.emptyForm(); this.showAddEditModal = true; }
  openEditModal(h: HolidayModel): void {
    this.isEditMode = true;
    this.form = { ...h };
    if (this.form.holiday_Date) {
      this.form.holiday_Date = new Date(this.form.holiday_Date).toISOString().split('T')[0];
    }
    this.showAddEditModal = true;
  }

  closeAddEditModal(): void {
    this.showAddEditModal = false;
    this.cdr.detectChanges(); // ← fixed
  }

  saveHoliday(): void {
    if (!this.form.holiday_Name?.trim()) { this.showToast('error', 'Holiday name is required.'); return; }
    if (!this.form.holiday_Date)         { this.showToast('error', 'Holiday date is required.'); return; }

    this.isSaving = true;
    const req$ = this.isEditMode ? this.holidayService.update(this.form) : this.holidayService.create(this.form);

    req$.subscribe({
      next: res => {
        this.isSaving = false;
        if (res.success) {
          this.showToast('success', this.isEditMode ? 'Holiday updated.' : 'Holiday created.');
          this.closeAddEditModal();
          this.loadHolidays();
          this.cdr.detectChanges();
        } else {
          this.showToast('error', res.message ?? 'Operation failed.');
          this.cdr.detectChanges();
        }
      },
      error: () => {
        this.isSaving = false;
        this.showToast('error', 'An error occurred.');
        this.cdr.detectChanges();
      }
    });
  }

  // ── Delete ─────────────────────────────────────────────────────────────
  openDeleteConfirm(id: number): void { this.pendingDeleteId = id; this.showDeleteConfirm = true; }
  closeDeleteConfirm(): void          { this.showDeleteConfirm = false; this.pendingDeleteId = null; }

  confirmDelete(): void {
    if (this.pendingDeleteId == null) return;
    this.isDeleting = true;
    this.holidayService.delete(this.pendingDeleteId).subscribe({
      next: res => {
        this.isDeleting = false;
        if (res.success) {
          this.showToast('success', 'Holiday deleted.');
          this.closeDeleteConfirm();
          this.loadHolidays();
        } else {
          this.showToast('error', res.message ?? 'Delete failed.');
          this.closeDeleteConfirm();
        }
      },
      error: () => {
        this.isDeleting = false;
        this.showToast('error', 'Delete failed.');
        this.closeDeleteConfirm();
      }
    });
  }

  // ── CSV Template Download static format for reference ──────────────────────────────────────────────
  downloadTemplate(): void {
    const rows = [
      'holiday_name,holiday_date,description',
      "New Year's Day,2026-01-01,National Holiday",
      'Chinese New Year,2026-01-29,Special Non-Working Holiday',
      'EDSA People Power Revolution,2026-02-25,Special Non-Working Holiday',
      'Araw ng Kagitingan,2026-04-09,Regular Holiday',
      'Maundy Thursday,2026-04-02,Regular Holiday',
      'Good Friday,2026-04-03,Regular Holiday',
      'Black Saturday,2026-04-04,Special Non-Working Holiday',
      'Labor Day,2026-05-01,Regular Holiday',
      'Eid al-Fitr,2026-05-01,Regular Holiday',
      'Independence Day,2026-06-12,Regular Holiday',
      'Ninoy Aquino Day,2026-08-21,Special Non-Working Holiday',
      'National Heroes Day,2026-08-31,Regular Holiday',
      'Bonifacio Day,2026-11-30,Regular Holiday',
      'Christmas Day,2026-12-25,Regular Holiday',
      'Rizal Day,2026-12-30,Regular Holiday',
    ].join('\n');

    const blob = new Blob([rows], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'holiday_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── CSV Import ─────────────────────────────────────────────────────────
  openImportModal(): void {
    this.importError     = '';
    this.csvPreviewRows  = [];
    this.csvAllRows      = [];
    this.csvTotalRows    = 0;
    this.showImportModal = true;
  }

  closeImportModal(): void {
    this.showImportModal = false;
    if (this.csvFileInput?.nativeElement) this.csvFileInput.nativeElement.value = '';
  }

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.csv')) {
      this.importError = 'Please select a valid .csv file.';
      this.csvPreviewRows = []; this.csvAllRows = [];
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text   = e.target?.result as string;
      const lines  = text.split('\n').map(l => l.trim()).filter(Boolean);
      const header = lines[0]?.toLowerCase() ?? '';

      const dataLines = header.includes('holiday_name') || header.includes('name')
        ? lines.slice(1)
        : lines;

      const parsed: CsvRow[] = dataLines.map(line => {
        const cols = line.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
        const name = cols[0] ?? '';
        const date = cols[1] ?? '';
        const desc = cols[2] ?? '';

        const row: CsvRow = {
          holiday_Name:        name,
          holiday_Date:        date,
          holiday_Description: desc,
        };

        if (!name) row.error = 'Name is required';
        else if (!date) row.error = 'Date is required';
        else if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) row.error = 'Date must be YYYY-MM-DD';

        return row;
      });

      this.csvTotalRows   = parsed.length;
      this.csvAllRows     = parsed.filter(r => !r.error);
      this.csvPreviewRows = parsed.slice(0, 5);
      this.importError    = parsed.some(r => r.error)
        ? `${parsed.filter(r => r.error).length} row(s) have errors and will be skipped.`
        : '';
    };
    reader.readAsText(file);
  }

  async importCSV(): Promise<void> {
    if (this.csvAllRows.length === 0) {
      this.importError = 'No valid rows to import.'; return;
    }
    this.isImporting = true;

    let successCount = 0;
    let failCount    = 0;

    for (const row of this.csvAllRows) {
      try {
        await this.holidayService.create(row).toPromise();
        successCount++;
      } catch {
        failCount++;
      }
    }

    this.isImporting = false;
    this.closeImportModal();
    this.loadHolidays();

    if (failCount === 0)
      this.showToast('success', `Imported ${successCount} holiday(s) successfully.`);
    else
      this.showToast('error', `Imported ${successCount}, failed ${failCount}.`);
  }

  // ── Helpers ────────────────────────────────────────────────────────────
  private emptyForm(): HolidayModel {
    return { holiday_Name: '', holiday_Date: '', holiday_Description: '' };
  }

  showToast(type: 'success' | 'error', message: string): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toast = { type, message };
    this.toastTimer = setTimeout(() => {
      this.toast = null;
      this.cdr.detectChanges(); // ← added so toast clears properly in UI
    }, 3000);
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' });
  }

  trackById(_: number, h: HolidayModel): number { return h.holiday_Id!; }
}