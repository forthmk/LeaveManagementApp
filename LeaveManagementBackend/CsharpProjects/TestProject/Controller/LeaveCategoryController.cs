using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Repository;
using TestProject.Security;

namespace TestProject.Controller
{
    [ApiController]
    [Route("api/leaveCategory")]
    [RequireLogin]
    public class LeaveCategoryController : ControllerBase
    {
        private readonly ILeaveCategoryRepository _repo;
        public LeaveCategoryController(ILeaveCategoryRepository repo) { _repo = repo; }

        // POST /api/leaveCategory/create
        [HttpPost("create")]
        [RequirePermission(PermissionModules.LeaveTypes, PermissionActions.Add)]
        public async Task<IActionResult> Create([FromBody] LeaveCategoryModel category)
        {
            try
            {
                var result = await _repo.CreateLeaveCategoryAsync(category);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // PUT /api/leaveCategory/update
        // Edit form needs Edit; the Activate/Deactivate button needs Delete. Either one may call this.
        [HttpPut("update")]
        public async Task<IActionResult> Update([FromBody] LeaveCategoryModel category)
        {
            try
            {
                var me = await HttpContext.RequestServices.GetRequiredService<IPermissionService>().GetForCurrentUserAsync(HttpContext);
                if (!me!.Can(PermissionModules.LeaveTypes, PermissionActions.Edit) &&
                    !me.Can(PermissionModules.LeaveTypes, PermissionActions.Delete))
                    return StatusCode(403, new { success = false, message = "You do not have permission to change leave types." });

                var result = await _repo.UpdateLeaveCategoryAsync(category);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveCategory/getAll
        [HttpGet("getAll")]
        public async Task<IActionResult> GetAll()
        {
            try
            {
                var result = await _repo.GetAllLeaveCategoriesAsync();
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveCategory/getById/{id}
        [HttpGet("getById/{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            try
            {
                var result = await _repo.GetLeaveCategoryByIdAsync(id);
                if (result == null)
                    return NotFound(new { success = false, message = "Leave category not found." });
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // PATCH /api/leaveCategory/deactivate/{id}
        [HttpPatch("deactivate/{id}")]
        [RequirePermission(PermissionModules.LeaveTypes, PermissionActions.Delete)]
        public async Task<IActionResult> Deactivate(int id)
        {
            try
            {
                var result = await _repo.DeactivateLeaveCategoryAsync(id);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveCategory/autoAssign?joiningDate=2024-01-15
        // NEW: Returns all active leave categories with auto-computed credits
        // for a specific employee based on their joining date.
        // VL/SL are calculated using probation (0-6 months) & anniversary logic.
        // Paternity/Maternity are returned as-is (admin assigns manually).
        [HttpGet("autoAssign")]
        public async Task<IActionResult> AutoAssign([FromQuery] DateTime joiningDate)
        {
            try
            {
                if (joiningDate == default)
                    return BadRequest(new { success = false, message = "joiningDate is required." });

                var result = await _repo.GetAutoAssignCreditsAsync(joiningDate);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }
    }
}