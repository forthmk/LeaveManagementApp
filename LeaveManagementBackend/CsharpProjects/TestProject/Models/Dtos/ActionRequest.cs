
namespace TestProject.Models
{
    public class ActionRequest
    {
        public int leaveRequest_Id{get;set;}
        public int actorEmployee_Id{get;set;}

        public string? cancelReason{get;set;}
    }
}