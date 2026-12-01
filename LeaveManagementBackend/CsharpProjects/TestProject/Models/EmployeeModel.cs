namespace TestProject.Models
{
    public class EmployeeModel
    {
        public int employee_Id { get; set; }
        public string employee_FullName { get; set; } = string.Empty;
        public string employee_Code { get; set; } = string.Empty;
        public string employee_Department { get; set; } = string.Empty;
        public DateTime? employee_DateOfBirth { get; set; }
        public DateTime? employee_JoiningDate { get; set; }
        public string employee_Role { get; set; } = "Employee";
        public bool isAdmin { get; set; } = false;
        public bool isApprover { get; set; } = false;
        public string employee_UserName { get; set; } = string.Empty;
        public string employee_Password { get; set; } = string.Empty;
        public string employee_Status { get; set; } = "Active";
        public DateTime createdAt { get; set; } = DateTime.UtcNow;
    }
}
