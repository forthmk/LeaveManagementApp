using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Controller;

namespace TestProject.Controller
{
    [ApiController]
    [Route("api/approver")]
    [TestProject.Security.RequireLogin]
    public class approverController: ControllerBase
    {
        [HttpGet("dashboard")]
        [SessionAuthorize("approver")]
        public IActionResult GetDashboard()
        {
            var sessionUser = HttpContext.Session.GetString("employee_userName");

            return Ok(new
            {
                success = true,
                message = $"welcome approver {sessionUser}",
                data = "Approver Dashboard data"
                
            });


            //only approver can approve request
           

        }

        [HttpPost("approver/{requestId}")]
        public IActionResult ApproveRquest(int requestId)
        {
            return Ok(new
            {
                success = true,
                message = $"Request {requestId} has been approves"
                
            });
        }

        [HttpPost("reject/rejectId")]
        public IActionResult RejectRequest(int rejectId)
        {
            return Ok(new
            {
                success = true,
                message = $"Request {rejectId} has been rejected"
                
            });
        }
    }
}