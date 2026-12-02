using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Repository;
using TestProject.Security;


namespace TestProject.Controller
{
    // Every endpoint uses the logged-in user from the server session.
    // Employee ids sent by the browser are not trusted for "who is acting".
    [ApiController]
    [Route("api/leaveRequest")]
    [RequireLogin]
    public class LeaveRequestController : ControllerBase
    {
        private readonly ILeaveRequestRepository _repo;
        private readonly IPermissionService _permissions;

        public LeaveRequestController(ILeaveRequestRepository repo, IPermissionService permissions)
        {
            _repo = repo;
            _permissions = permissions;
        }

        private int Me => HttpContext.CurrentEmployeeId();
        private async Task<EffectivePermissions> MyPermissions() => (await _permissions.GetForCurrentUserAsync(HttpContext))!;
        private ObjectResult Forbidden(string message) => StatusCode(403, new { success = false, message });

        // POST /api/leaveRequest/create  → files leave for the logged-in user
        [HttpPost("create")]
        [RequirePermission(PermissionModules.MyRequests, PermissionActions.Add)]
        public async Task<IActionResult> Create([FromBody] LeaveRequestModel request)
        {
            try
            {
                request.employee_Id = Me;
                return Ok(new { success = true, data = await _repo.CreateAsync(request) });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // PUT /api/leaveRequest/update  → only the owner (or an admin)
        [HttpPut("update")]
        public async Task<IActionResult> Update([FromBody] LeaveRequestModel request)
        {
            try
            {
                var existing = await _repo.GetByIdAsync(request.leaveRequest_Id);
                if (existing == null) return NotFound(new { success = false, message = "Not found." });
                if (existing.employee_Id != Me && !(await MyPermissions()).IsAdmin)
                    return Forbidden("You can only edit your own leave requests.");
                return Ok(new { success = true, data = await _repo.UpdateAsync(request) });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveRequest/getById/{id}  → owner, or someone who can see all requests
        [HttpGet("getById/{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            try
            {
                var result = await _repo.GetByIdAsync(id);
                if (result == null) return NotFound(new { success = false, message = "Not found." });
                if (result.employee_Id != Me && !(await MyPermissions()).Can(PermissionModules.AllRequests))
                    return Forbidden("You cannot view this leave request.");
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveRequest/getList  → General LIST (no role filter)
        [HttpGet("getList")]
        [RequirePermission(PermissionModules.AllRequests, PermissionActions.View)]
        public async Task<IActionResult> GetList()
        {
            try
            {
                if (!(await MyPermissions()).IsAdmin) return Forbidden("Admin access required.");
                return Ok(new { success = true, data = await _repo.GetListAsync() });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveRequest/getAll/{actorEmployeeId}  → Admin (id in the URL is ignored)
        [HttpGet("getAll/{actorEmployeeId}")]
        [RequirePermission(PermissionModules.AllRequests, PermissionActions.View)]
        public async Task<IActionResult> GetAll(int actorEmployeeId)
        {
            try { return Ok(new { success = true, data = await _repo.GetAllAsync(Me) }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveRequest/getByDepartment/{actorEmployeeId}  → Approver (id in the URL is ignored)
        [HttpGet("getByDepartment/{actorEmployeeId}")]
        [RequirePermission(PermissionModules.AllRequests, PermissionActions.View)]
        public async Task<IActionResult> GetByDepartment(int actorEmployeeId)
        {
            try { return Ok(new { success = true, data = await _repo.GetByDepartmentAsync(Me) }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // GET /api/leaveRequest/getByEmployee/{employeeId}  → own requests, or anyone's with All Requests access
        [HttpGet("getByEmployee/{employeeId}")]
        public async Task<IActionResult> GetByEmployee(int employeeId)
        {
            try
            {
                if (employeeId != Me && !(await MyPermissions()).Can(PermissionModules.AllRequests))
                    return Forbidden("You can only view your own leave requests.");
                return Ok(new { success = true, data = await _repo.GetByEmployeeAsync(employeeId) });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // PUT /api/leaveRequest/approve
        [HttpPut("approve")]
        [RequirePermission(PermissionModules.AllRequests, PermissionActions.Approve)]
        public async Task<IActionResult> Approve([FromBody] ActionRequest req)
        {
            try { return Ok(new { success = true, data = await _repo.ApproveAsync(req.leaveRequest_Id, Me) }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // PUT /api/leaveRequest/reject
        [HttpPut("reject")]
        [RequirePermission(PermissionModules.AllRequests, PermissionActions.Reject)]
        public async Task<IActionResult> Reject([FromBody] ActionRequest req)
        {
            try { return Ok(new { success = true, data = await _repo.RejectAsync(req.leaveRequest_Id, Me, req.cancelReason ?? "") }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // PUT /api/leaveRequest/cancel  → the database only lets the owner cancel
        [HttpPut("cancel")]
        [RequirePermission(PermissionModules.MyRequests, PermissionActions.Cancel)]
        public async Task<IActionResult> Cancel([FromBody] ActionRequest req)
        {
            try { return Ok(new { success = true, data = await _repo.CancelAsync(req.leaveRequest_Id, Me, req.cancelReason ?? "") }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }
    }
}
