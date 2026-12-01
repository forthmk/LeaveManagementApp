using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Repository;

namespace TestProject.Controller
{
    [ApiController]
    [Route("api/leaveBalance")]
    public class LeaveBalanceController : ControllerBase
    {
        private readonly ILeaveBalanceRepository _repo;
        public LeaveBalanceController(ILeaveBalanceRepository repo) { _repo = repo; }

        // POST /api/leaveBalance/create
        [HttpPost("create")]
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