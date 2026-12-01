namespace TestProject.Models
{
    public class DepartmentApproverModel
    {
        public int deptApprover_Id { get; set; }
        public string department_Name { get; set; } = string.Empty;
        public int approver_EmployeeId { get; set; }
        public string deptApprover_Status { get; set; } = "Active";
        public DateTime createdAt { get; set; } = DateTime.UtcNow;
        public DateTime updatedAt { get; set; } = DateTime.UtcNow;
        public string approver_FullName { get; set; } = string.Empty;
        public string approver_Code { get; set; } = string.Empty;
        public string approver_Role { get; set; } = string.Empty;
        public string approver_AccountStatus { get; set; } = string.Empty;
    }
}
