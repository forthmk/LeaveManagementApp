using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Repository;


namespace TestProject.Controller
{
    [ApiController]
    [Route("api/leaveRequest")]
    public class LeaveRequestController : ControllerBase
    {
        private readonly ILeaveRequestRepository _repo;
        public LeaveRequestController(ILeaveRequestRepository repo) { _repo = repo; }

        // POST /api/leaveRequest/create
        [HttpPost("create")]
        public async Task<IActionResult> Create([FromBody] LeaveRequestModel request)
        {
            try { return Ok(new { success = true, data = await _repo.CreateAsync(request) }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // PUT /api/leaveRequest/update
        [HttpPut("update")]
        public async Task<IActionResult> Update([FromBody] LeaveRequestModel request)
        {
            try { return Ok(new { success = true, data = await _repo.UpdateAsync(request) }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveRequest/getById/{id}
        [HttpGet("getById/{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            try
            {
                var result = await _repo.GetByIdAsync(id);
                if (result == null) return NotFound(new { success = false, message = "Not found." });
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveRequest/getList  → General LIST (no role filter)
        [HttpGet("getList")]
        public async Task<IActionResult> GetList()
        {
            try { return Ok(new { success = true, data = await _repo.GetListAsync() }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveRequest/getAll/{actorEmployeeId}  → Admin
        [HttpGet("getAll/{actorEmployeeId}")]
        public async Task<IActionResult> GetAll(int actorEmployeeId)
        {
            try { return Ok(new { success = true, data = await _repo.GetAllAsync(actorEmployeeId) }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveRequest/getByDepartment/{actorEmployeeId}  → Approver
        [HttpGet("getByDepartment/{actorEmployeeId}")]
        public async Task<IActionResult> GetByDepartment(int actorEmployeeId)
        {
            try { return Ok(new { success = true, data = await _repo.GetByDepartmentAsync(actorEmployeeId) }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveRequest/getByEmployee/{employeeId}  → Employee
        [HttpGet("getByEmployee/{employeeId}")]
        public async Task<IActionResult> GetByEmployee(int employeeId)
        {
            try { return Ok(new { success = true, data = await _repo.GetByEmployeeAsync(employeeId) }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // PUT /api/leaveRequest/approve
        [HttpPut("approve")]
        public async Task<IActionResult> Approve([FromBody] ActionRequest req)
        {
            try { return Ok(new { success = true, data = await _repo.ApproveAsync(req.leaveRequest_Id, req.actorEmployee_Id) }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // PUT /api/leaveRequest/reject
        [HttpPut("reject")]
        public async Task<IActionResult> Reject([FromBody] ActionRequest req)
        {
            try { return Ok(new { success = true, data = await _repo.RejectAsync(req.leaveRequest_Id, req.actorEmployee_Id, req.cancelReason ?? "") }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // PUT /api/leaveRequest/cancel
        [HttpPut("cancel")]
        public async Task<IActionResult> Cancel([FromBody] ActionRequest req)
        {
            try { return Ok(new { success = true, data = await _repo.CancelAsync(req.leaveRequest_Id, req.actorEmployee_Id, req.cancelReason ?? "") }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ← REMOVE the old inline ActionRequest class that was here
    }
}