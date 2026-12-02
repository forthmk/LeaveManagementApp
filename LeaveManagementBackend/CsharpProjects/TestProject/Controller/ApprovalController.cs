using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Repository;
using TestProject.Security;

namespace TestProject.Controller
{
    [ApiController]
    [Route("api/approval")]
    [RequireLogin]
    public class ApprovalController : ControllerBase
    {
        private readonly IApprovalRepository _repo;
        private readonly IPermissionService _permissions;
        private readonly ILeaveRequestRepository _leaveRequests;
        public ApprovalController(IApprovalRepository repo, IPermissionService permissions, ILeaveRequestRepository leaveRequests)
        {
            _repo = repo;
            _permissions = permissions;
            _leaveRequests = leaveRequests;
        }

        private int Me => HttpContext.CurrentEmployeeId();
        private async Task<bool> CanSeeAll() =>
            (await _permissions.GetForCurrentUserAsync(HttpContext))!.Can(PermissionModules.AllRequests);

        // Called right after someone files leave: only for their own request.
        [HttpPost("create")]
        [RequirePermission(PermissionModules.MyRequests, PermissionActions.Add)]
        public async Task<IActionResult> Create([FromBody] ApprovalModel approval)
        {
            try
            {
                var request = await _leaveRequests.GetByIdAsync(approval.leaveRequest_Id);
                if (request == null || request.employee_Id != Me)
                    return StatusCode(403, new { success = false, message = "You can only submit your own leave request for approval." });
                var result = await _repo.CreateApprovalAsync(approval);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getAll")]
        [RequirePermission(PermissionModules.AllRequests, PermissionActions.View)]
        public async Task<IActionResult> GetAll()
        {
            try { var result = await _repo.GetAllApprovalsAsync(); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getById/{id}")]
        [RequirePermission(PermissionModules.AllRequests, PermissionActions.View)]
        public async Task<IActionResult> GetById(int id)
        {
            try
            {
                var result = await _repo.GetApprovalByIdAsync(id);
                if (result == null) return NotFound(new { success = false, message = "Approval not found." });
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getByApprover/{approverEmployeeId}")]
        public async Task<IActionResult> GetByApprover(int approverEmployeeId)
        {
            try
            {
                if (approverEmployeeId != Me && !await CanSeeAll())
                    return StatusCode(403, new { success = false, message = "You can only view your own approvals." });
                var result = await _repo.GetApprovalsByApproverAsync(approverEmployeeId);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getPendingByApprover/{approverEmployeeId}")]
        public async Task<IActionResult> GetPendingByApprover(int approverEmployeeId)
        {
            try
            {
                if (approverEmployeeId != Me && !await CanSeeAll())
                    return StatusCode(403, new { success = false, message = "You can only view your own approvals." });
                var result = await _repo.GetPendingApprovalsByApproverAsync(approverEmployeeId);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // The approver is always the logged-in user; the id in the URL is ignored.
        [HttpPost("approve/{leaveRequestId}/{approverEmployeeId}")]
        [RequirePermission(PermissionModules.AllRequests, PermissionActions.Approve)]
        public async Task<IActionResult> Approve(int leaveRequestId, int approverEmployeeId)
        {
            try { var result = await _repo.ApproveLeaveAsync(leaveRequestId, Me); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpPost("reject/{leaveRequestId}/{approverEmployeeId}")]
        [RequirePermission(PermissionModules.AllRequests, PermissionActions.Reject)]
        public async Task<IActionResult> Reject(int leaveRequestId, int approverEmployeeId, [FromBody] string rejectReason)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(rejectReason))
                    return BadRequest(new { success = false, message = "Rejection reason is required." });
                var result = await _repo.RejectLeaveAsync(leaveRequestId, Me, rejectReason);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("summary")]
        [RequirePermission(PermissionModules.AllRequests, PermissionActions.View)]
        public async Task<IActionResult> GetSummary()
        {
            try { var result = await _repo.GetSummaryAsync(); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }
    }
}
