using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Repository;

namespace TestProject.Controller
{
    [ApiController]
    [Route("api/approval")]
    public class ApprovalController : ControllerBase
    {
        private readonly IApprovalRepository _repo;
        public ApprovalController(IApprovalRepository repo) { _repo = repo; }

        [HttpPost("create")]
        public async Task<IActionResult> Create([FromBody] ApprovalModel approval)
        {
            try { var result = await _repo.CreateApprovalAsync(approval); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getAll")]
        public async Task<IActionResult> GetAll()
        {
            try { var result = await _repo.GetAllApprovalsAsync(); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getById/{id}")]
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
            try { var result = await _repo.GetApprovalsByApproverAsync(approverEmployeeId); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("getPendingByApprover/{approverEmployeeId}")]
        public async Task<IActionResult> GetPendingByApprover(int approverEmployeeId)
        {
            try { var result = await _repo.GetPendingApprovalsByApproverAsync(approverEmployeeId); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpPost("approve/{leaveRequestId}/{approverEmployeeId}")]
        public async Task<IActionResult> Approve(int leaveRequestId, int approverEmployeeId)
        {
            try { var result = await _repo.ApproveLeaveAsync(leaveRequestId, approverEmployeeId); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpPost("reject/{leaveRequestId}/{approverEmployeeId}")]
        public async Task<IActionResult> Reject(int leaveRequestId, int approverEmployeeId, [FromBody] string rejectReason)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(rejectReason))
                    return BadRequest(new { success = false, message = "Rejection reason is required." });
                var result = await _repo.RejectLeaveAsync(leaveRequestId, approverEmployeeId, rejectReason);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpGet("summary")]
        public async Task<IActionResult> GetSummary()
        {
            try { var result = await _repo.GetSummaryAsync(); return Ok(new { success = true, data = result }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }
    }
}
