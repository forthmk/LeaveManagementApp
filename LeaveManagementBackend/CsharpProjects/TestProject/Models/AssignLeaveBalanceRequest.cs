namespace TestProject.Models
{
    public class AssignLeaveBalanceRequest
    {
        public int employee_Id { get; set; }
        public int leaveCategory_Id { get; set; }
        public int leaveBalance_Year { get; set; }
    }
}