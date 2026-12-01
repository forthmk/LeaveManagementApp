namespace TestProject.Models
{
    public class ApprovalModel
    {
        public int approval_Id { get; set; }
        public int leaveRequest_Id { get; set; }
        public int approver_EmployeeId { get; set; }
        public string approval_Status { get; set; } = "Pending";
        public string approval_RejectReason { get; set; } = string.Empty;
        public DateTime? approval_ActionOn { get; set; }
        public DateTime createdAt { get; set; } = DateTime.UtcNow;
        public DateTime updatedAt { get; set; } = DateTime.UtcNow;
        public string leaveRequest_RefNo { get; set; } = string.Empty;
        public int? employee_Id { get; set; }
        public int? leaveCategory_Id { get; set; }
        public string leaveRequest_Reason { get; set; } = string.Empty;
        public DateTime? leaveRequest_DateFrom { get; set; }
        public DateTime? leaveRequest_DateTo { get; set; }
        public int? leaveRequest_TotalDays { get; set; }
        public string leaveRequest_Status { get; set; } = string.Empty;
        public string employee_FullName { get; set; } = string.Empty;
        public string employee_Department { get; set; } = string.Empty;
    }
}
