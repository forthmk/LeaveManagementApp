namespace TestProject.Models
{
    public class LeaveRequestModel
    {
        // ── Core fields (DB columns) ─────────────────────────────────────
        public int leaveRequest_Id { get; set; }
        public string leaveRequest_RefNo { get; set; } = string.Empty;
        public int employee_Id { get; set; }
        public int leaveCategory_Id { get; set; }
        public string leaveRequest_Reason { get; set; } = string.Empty;
        public DateTime leaveRequest_FiledOn { get; set; } = DateTime.UtcNow;
        public DateTime leaveRequest_DateFrom { get; set; }
        public DateTime leaveRequest_DateTo { get; set; }
        public int leaveRequest_TotalDays { get; set; } = 0;
        public double leaveRequest_TotalHours { get; set; } = 0;
        public TimeSpan? leaveRequest_TimeIn { get; set; }
        public TimeSpan? leaveRequest_TimeOut { get; set; }
        public string leaveRequest_Status { get; set; } = "Pending";
        public int? approvedBy_EmployeeId { get; set; }
        public DateTime? leaveRequest_ApprovedOn { get; set; }
        public string leaveRequest_CancelReason { get; set; } = string.Empty;
        public DateTime? leaveRequest_CancelledOn { get; set; }
        public DateTime createdAt { get; set; } = DateTime.UtcNow;
        public DateTime updatedAt { get; set; } = DateTime.UtcNow;

        // ── Joined/display fields (from SP JOINs, no DB column needed) ──
        public string? employee_FullName { get; set; }
        public string? employee_Department { get; set; }
        public string? leaveCategory_Name { get; set; }
        public string? leaveCategory_Code { get; set; }
        public string? approver_FullName { get; set; }
    }
}