namespace TestProject.Models
{
    public class EmployeeLeaveBalanceModel
    {
        public int leaveBalance_Id { get; set; }
        public int employee_Id { get; set; }
        public int leaveCategory_Id { get; set; }
        public string? leaveCategory_Name { get; set; }
        public string? leaveCategory_Code { get; set; }
        public int leaveBalance_Year { get; set; } = DateTime.UtcNow.Year;
        public decimal leaveBalance_TotalCredits { get; set; } = 0;
        public decimal leaveBalance_UsedDays { get; set; } = 0;
        public decimal leaveBalance_Remaining => leaveBalance_TotalCredits - leaveBalance_UsedDays;
        public DateTime createdAt { get; set; } = DateTime.UtcNow;
        public DateTime updatedAt { get; set; } = DateTime.UtcNow;
    }
}
