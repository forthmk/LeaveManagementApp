using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Controller;

namespace TestProject.Controller
{
    [ApiController]
    [Route("api/admin")]
    public class adminController: ControllerBase
    {
        [HttpGet("dashboard")]
        [SessionAuthorize("Admin")]
        public IActionResult GetDashboard()
        {
            var sessionUser = HttpContext.Session.GetString("employee_userName");

            return Ok(new
            {
                success = true,
                message = $" Welcome admin {sessionUser}",
                date = "admin dashboard data"
            });

        }

        [HttpGet("reports")]
        [SessionAuthorize("Admin")]
        public IActionResult AdminGetReports()
        {
            var sessionRole = HttpContext.Session.GetString("employee_Role");
            var sessionUser = HttpContext.Session.GetString("employee_userName");

            return Ok(new
            {
                success = true,
                message = $"Reports fetch for role {sessionRole}",
                accessedBy = sessionUser
                
            });
                           
        }

        [HttpGet("employees")]
        [SessionAuthorize("Admin")]
        public IActionResult GetAllEmployees()
        {
            return Ok(new
            {
                success = true,
                message = "employee list fetched"
            });
            
        }

        
        
    }
}