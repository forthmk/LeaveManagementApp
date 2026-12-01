namespace TestProject.Models
{
    public class CalendarModel
    {
        public int calendar_Id { get; set; }
        public int leaveRequest_Id { get; set; }
        public int employee_Id { get; set; }
        public string calendar_Title { get; set; } = string.Empty;
        public DateTime calendar_DateFrom { get; set; }
        public DateTime calendar_DateTo { get; set; }
        public int calendar_TotalDays { get; set; }
        public string calendar_Department { get; set; } = string.Empty;
        public DateTime createdAt { get; set; } = DateTime.UtcNow;
        public string employee_FullName { get; set; } = string.Empty;
        public string employee_Code { get; set; } = string.Empty;
    }
}
