namespace TestProject.Models
{
    public class LeaveCategoryModel
    {
        public int      leaveCategory_Id          { get; set; }
        public string   leaveCategory_Name        { get; set; } = string.Empty;
        public string   leaveCategory_Code        { get; set; } = string.Empty;
        public decimal  leaveCategory_Credits     { get; set; }
        public string   leaveCategory_CreditType  { get; set; } = "per year";
        public string   leaveCategory_Status      { get; set; } = "Active";
        public bool     leaveCategory_RequiresTime { get; set; } = false;
        public DateTime createdAt                 { get; set; } = DateTime.UtcNow;
        public DateTime updatedAt                 { get; set; } = DateTime.UtcNow;
    }

    // ── Returned by AUTO_ASSIGN_BY_EMPLOYEE operation ────────────────────
    public class LeaveCategoryAutoAssignModel
    {
        public int      leaveCategory_Id   { get; set; }
        public string   leaveCategory_Name { get; set; } = string.Empty;
        public string   leaveCategory_Code { get; set; } = string.Empty;
        public string   leaveCategory_Status { get; set; } = string.Empty;
        public decimal  auto_Credits       { get; set; }   // 
        public int      monthsWorked       { get; set; }
        public int      yearsWorked        { get; set; }
        public bool     isOnProbation      { get; set; }
    }
}