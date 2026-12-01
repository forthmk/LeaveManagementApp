namespace TestProject.Models
{
    public class ReportSummaryModel
    {
        public int totalRequests { get; set; }
        public int totalApproved { get; set; }
        public int totalRejected { get; set; }
        public int totalPending { get; set; }
    }

    public class ReportByTypeModel
    {
        public string leaveCategory_Code { get; set; } = string.Empty;
        public string leaveCategory_Name { get; set; } = string.Empty;
        public int totalCount { get; set; }
    }

    public class ReportByDepartmentModel
    {
        public string employee_Department { get; set; } = string.Empty;
        public int totalCount { get; set; }
    }

    public class ReportDetailModel
    {
        public string employee_FullName { get; set; } = string.Empty;
        public string employee_Department { get; set; } = string.Empty;
        public decimal vl_Credits { get; set; }
        public decimal vl_Used { get; set; }
        public decimal vl_Left { get; set; }
        public decimal sl_Credits { get; set; }
        public decimal sl_Used { get; set; }
        public decimal sl_Left { get; set; }
        public decimal total_DaysUsed { get; set; }
    }
}