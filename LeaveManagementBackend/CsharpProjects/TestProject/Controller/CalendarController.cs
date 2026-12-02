using Microsoft.AspNetCore.Mvc;
using TestProject.Repository;
using TestProject.Security;
using TestProject.Models;
namespace TestProject.Controller
{
    [ApiController]
    [Route("api/calendar")]
    [RequireLogin]
    public class CalendarController : ControllerBase
    {
        private readonly ICalendarRepository _repo;
        public CalendarController(ICalendarRepository repo) { _repo = repo; }

        //
// Adds an approved leave to the calendar (done by whoever approves).
[HttpPost("create")]
[RequirePermission(PermissionModules.AllRequests, PermissionActions.Approve)]
public async Task<IActionResult> Create([FromBody] CalendarModel request)
{
    try
    {
        var result = await _repo.CreateCalendarAsync(request.leaveRequest_Id);
        return Ok(new { success = true, data = result });
    }
    catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
}

        [HttpGet("getAll")]
        public async Task<IActionResult> GetAll()
        {
            try { var result = await _repo.GetAllCalendarAsync(); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getById/{calendarId}")]
        public async Task<IActionResult> GetById(int calendarId)
        {
            try
            {
                var result = await _repo.GetCalendarByIdAsync(calendarId);
                if (result == null) return NotFound(new { success = false, message = "Calendar entry not found." });
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getByEmployee/{employeeId}")]
        public async Task<IActionResult> GetByEmployee(int employeeId)
        {
            try { var result = await _repo.GetCalendarByEmployeeAsync(employeeId); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getByDepartment/{departmentName}")]
        public async Task<IActionResult> GetByDepartment(string departmentName)
        {
            try { var result = await _repo.GetCalendarByDepartmentAsync(departmentName); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getByDateRange")]
        public async Task<IActionResult> GetByDateRange([FromQuery] DateTime startDate, [FromQuery] DateTime endDate)
        {
            try { var result = await _repo.GetCalendarByDateRangeAsync(startDate, endDate); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }
    }
}