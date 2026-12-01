namespace TestProject.Models
{
    public class ApprovalSummaryModel
    {
        public int totalPending { get; set; }
        public int totalApproved { get; set; }
        public int totalRejected { get; set; }
        public int totalApprovedThisYear { get; set; }
    }
}
