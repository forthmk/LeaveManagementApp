using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Repository;
using TestProject.Security;

namespace TestProject.Controller
{
    [ApiController]
    [Route("api/departmentApprover")]
    [RequireLogin]
    public class DepartmentApproverController : ControllerBase
    {
        private readonly IDepartmentApproverRepository _repo;

        public DepartmentApproverController(IDepartmentApproverRepository repo) { _repo = repo; }

        // ── POST api/departmentApprover/create ────────────────────────────
        [HttpPost("create")]
        [RequirePermission(PermissionModules.Employees, PermissionActions.Edit)]
        public async Task<IActionResult> Create([FromBody] DepartmentApproverModel deptApprover)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(deptApprover.department_Name))
                    return BadRequest(new { success = false, message = "Department name is required." });

                if (deptApprover.approver_EmployeeId <= 0)
                    return BadRequest(new { success = false, message = "Approver employee ID is required." });

                var result = await _repo.CreateDepartmentApproverAsync(deptApprover);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── PUT api/departmentApprover/update ─────────────────────────────
        [HttpPut("update")]
        [RequirePermission(PermissionModules.Employees, PermissionActions.Edit)]
        public async Task<IActionResult> Update([FromBody] DepartmentApproverModel deptApprover)
        {
            try
            {
                if (deptApprover.deptApprover_Id <= 0)
                    return BadRequest(new { success = false, message = "Department approver ID is required." });

                var result = await _repo.UpdateDepartmentApproverAsync(deptApprover);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── GET api/departmentApprover/getAll ─────────────────────────────
        [HttpGet("getAll")]
        [RequirePermission(PermissionModules.Employees, PermissionActions.View)]
        public async Task<IActionResult> GetAll()
        {
            try
            {
                var result = await _repo.GetAllDepartmentApproversAsync();
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── GET api/departmentApprover/getById/{id} ───────────────────────
        [HttpGet("getById/{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            try
            {
                var result = await _repo.GetDepartmentApproverByIdAsync(id);
                if (result == null)
                    return NotFound(new { success = false, message = "Department approver not found." });

                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── GET api/departmentApprover/getByDepartment/{departmentName} ───
        [HttpGet("getByDepartment/{departmentName}")]
        public async Task<IActionResult> GetByDepartment(string departmentName)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(departmentName))
                    return BadRequest(new { success = false, message = "Department name is required." });

                var result = await _repo.GetByDepartmentAsync(departmentName);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── PATCH api/departmentApprover/deactivate/{id} ──────────────────
        [HttpPatch("deactivate/{id}")]
        [RequirePermission(PermissionModules.Employees, PermissionActions.Edit)]
        public async Task<IActionResult> Deactivate(int id)
        {
            try
            {
                if (id <= 0)
                    return BadRequest(new { success = false, message = "Department approver ID is required." });

                var result = await _repo.DeactivateDepartmentApproverAsync(id);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }
    }
}