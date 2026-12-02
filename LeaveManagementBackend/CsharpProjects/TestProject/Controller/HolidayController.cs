using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Repository;
using TestProject.Security;

namespace TestProject.Controller
{
    [ApiController]
    [Route("api/holiday")]
    [RequireLogin]
    public class HolidayController : ControllerBase
    {
        private readonly IHolidayRepository _repo;
        public HolidayController(IHolidayRepository repo) { _repo = repo; }

        [HttpPost("create")]
        [RequirePermission(PermissionModules.Holidays, PermissionActions.Add)]
        public async Task<IActionResult> Create([FromBody] HolidayModel holiday)
        {
            try { var result = await _repo.CreateHolidayAsync(holiday); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpPut("update")]
        [RequirePermission(PermissionModules.Holidays, PermissionActions.Edit)]
        public async Task<IActionResult> Update([FromBody] HolidayModel holiday)
        {
            try { var result = await _repo.UpdateHolidayAsync(holiday); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getAll")]
        public async Task<IActionResult> GetAll()
        {
            try { var result = await _repo.GetAllHolidaysAsync(); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getById/{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            try
            {
                var result = await _repo.GetHolidayByIdAsync(id);
                if (result == null) return NotFound(new { success = false, message = "Holiday not found." });
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getByDateRange")]
        public async Task<IActionResult> GetByDateRange([FromQuery] DateTime startDate, [FromQuery] DateTime endDate)
        {
            try { var result = await _repo.GetHolidaysByDateRangeAsync(startDate, endDate); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpDelete("delete/{id}")]
        [RequirePermission(PermissionModules.Holidays, PermissionActions.Delete)]
        public async Task<IActionResult> Delete(int id)
        {
            try { await _repo.DeleteHolidayAsync(id); return Ok(new { success = true, message = "Holiday deleted successfully." }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }
    }
}
