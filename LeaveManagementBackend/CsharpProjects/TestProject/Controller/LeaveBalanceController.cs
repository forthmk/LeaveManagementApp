using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Repository;
using TestProject.Security;

namespace TestProject.Controller
{
    [ApiController]
    [Route("api/leaveBalance")]
    [RequireLogin]
    public class LeaveBalanceController : ControllerBase
    {
        private readonly ILeaveBalanceRepository _repo;
        private readonly IPermissionService _permissions;
        public LeaveBalanceController(ILeaveBalanceRepository repo, IPermissionService permissions)
        {
            _repo = repo;
            _permissions = permissions;
        }

        private int Me => HttpContext.CurrentEmployeeId();

        // People who can assign credits (Leave Balances > Add) can see everyone's balances.
        private async Task<bool> CanManageBalances() =>
            (await _permissions.GetForCurrentUserAsync(HttpContext))!.Can(PermissionModules.LeaveBalances, PermissionActions.Add);

        // POST /api/leaveBalance/create
        [HttpPost("create")]
        [RequirePermission(PermissionModules.LeaveBalances, PermissionActions.Add)]
        public async Task<IActionResult> Create([FromBody] EmployeeLeaveBalanceModel leaveBalance)
        {
            try
            {
                var result = await _repo.CreateLeaveBalanceAsync(leaveBalance);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // PUT /api/leaveBalance/update
        [HttpPut("update")]
        [RequirePermission(PermissionModules.LeaveBalances, PermissionActions.Add)]
        public async Task<IActionResult> Update([FromBody] EmployeeLeaveBalanceModel leaveBalance)
        {
            try
            {
                var result = await _repo.UpdateLeaveBalanceAsync(leaveBalance);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveBalance/getById/{id}
        [HttpGet("getById/{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            try
            {
                var result = await _repo.GetLeaveBalanceByIdAsync(id);
                if (result == null)
                    return NotFound(new { success = false, message = "Leave balance not found." });
                if (result.employee_Id != Me && !await CanManageBalances())
                    return StatusCode(403, new { success = false, message = "You can only view your own balance." });
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveBalance/getAll
        [HttpGet("getAll")]
        public async Task<IActionResult> GetAll()
        {
            try
            {
                var result = await _repo.GetAllLeaveBalancesAsync();
                if (!await CanManageBalances())
                    result = result.Where(b => b.employee_Id == Me).ToList();
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveBalance/getByEmployee/{employeeId}
        [HttpGet("getByEmployee/{employeeId}")]
        public async Task<IActionResult> GetByEmployee(int employeeId)
        {
            try
            {
                if (employeeId != Me && !await CanManageBalances())
                    return StatusCode(403, new { success = false, message = "You can only view your own balance." });
                var result = await _repo.GetLeaveBalancesByEmployeeAsync(employeeId);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveBalance/getByEmployeeAndCategory/{employeeId}/{categoryId}/{year} added
        [HttpGet("getByEmployeeAndCategory/{employeeId}/{categoryId}/{year}")]
        public async Task<IActionResult> GetByEmployeeAndCategory(
            int employeeId, int categoryId, int year)
        {
            try
            {
                if (employeeId != Me && !await CanManageBalances())
                    return StatusCode(403, new { success = false, message = "You can only view your own balance." });
                var result = await _repo.GetBalanceByEmployeeAndCategoryAsync(
                    employeeId, categoryId, year);
                if (result == null)
                    return NotFound(new { success = false, message = "Leave balance not found." });
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // POST /api/leaveBalance/deduct added
        [HttpPost("deduct")]
        public async Task<IActionResult> Deduct([FromBody] DeductLeaveBalanceRequest request)
        {
            try
            {
                if (!(await _permissions.GetForCurrentUserAsync(HttpContext))!.IsAdmin)
                    return StatusCode(403, new { success = false, message = "Admin access required." });
                var result = await _repo.DeductLeaveBalanceAsync(
                    request.employee_Id,
                    request.leaveCategory_Id,
                    request.year,
                    request.days
                );
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }
    }

    // Request model for deduct endpoint
    public class DeductLeaveBalanceRequest
    {
        public int employee_Id { get; set; }
        public int leaveCategory_Id { get; set; }
        public int year { get; set; }
        public decimal days { get; set; }
    }
}