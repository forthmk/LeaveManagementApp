using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Repository;
using TestProject.Security;

namespace TestProject.Controller
{
    [ApiController]
    [Route("api/permission")]
    [RequireLogin]
    public class PermissionController : ControllerBase
    {
        private readonly IPermissionRepository _repo;
        private readonly IPermissionService _permissions;

        public PermissionController(IPermissionRepository repo, IPermissionService permissions)
        {
            _repo = repo;
            _permissions = permissions;
        }

        // ── GET api/permission/my ─────────────────────────────────────────
        // What the logged-in user can see and do (used to build the sidebar and buttons).
        [HttpGet("my")]
        public async Task<IActionResult> GetMine()
        {
            try
            {
                var me = await _permissions.GetForCurrentUserAsync(HttpContext);
                if (me == null) return Unauthorized(new { success = false, message = "You are not logged in." });
                return Ok(new
                {
                    success = true,
                    data = new
                    {
                        employee_Id = me.EmployeeId,
                        isAdmin     = me.IsAdmin,
                        isApprover  = me.IsApprover,
                        isCustom    = me.IsCustom,
                        permissions = me.Modules.Values
                    }
                });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── GET api/permission/modules ────────────────────────────────────
        [HttpGet("modules")]
        [RequirePermission(PermissionModules.Users, PermissionActions.View)]
        public async Task<IActionResult> GetModules()
        {
            try { return Ok(new { success = true, data = await _permissions.GetModulesAsync() }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── GET api/permission/users ──────────────────────────────────────
        [HttpGet("users")]
        [RequirePermission(PermissionModules.Users, PermissionActions.View)]
        public async Task<IActionResult> GetUsers()
        {
            try { return Ok(new { success = true, data = await _repo.GetUsersAsync() }); }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── GET api/permission/user/{employeeId} ──────────────────────────
        [HttpGet("user/{employeeId:int}")]
        [RequirePermission(PermissionModules.Users, PermissionActions.View)]
        public async Task<IActionResult> GetUser(int employeeId)
        {
            try
            {
                var eff = await _permissions.GetForEmployeeAsync(employeeId);
                if (eff == null) return NotFound(new { success = false, message = "Employee not found." });

                return Ok(new
                {
                    success = true,
                    data = new UserPermissionsResponse
                    {
                        employee_Id       = eff.EmployeeId,
                        employee_FullName = eff.FullName,
                        employee_Role     = eff.Role,
                        isAdmin           = eff.IsAdmin,
                        isApprover        = eff.IsApprover,
                        isCustom          = eff.IsCustom,
                        isEditable        = !eff.IsAdmin && eff.EmployeeId != HttpContext.CurrentEmployeeId(),
                        permissions       = eff.Modules.Values.ToList()
                    }
                });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── PUT api/permission/user/{employeeId} ──────────────────────────
        [HttpPut("user/{employeeId:int}")]
        [RequirePermission(PermissionModules.Users, PermissionActions.Edit)]
        public async Task<IActionResult> SaveUser(int employeeId, [FromBody] SaveUserPermissionsRequest request)
        {
            try
            {
                var blocked = await CheckEditable(employeeId);
                if (blocked != null) return blocked;

                var target = await _permissions.GetForEmployeeAsync(employeeId);
                var modules = await _permissions.GetModulesAsync();
                var clean = _permissions.Normalize(request.permissions ?? new(), modules, target!.IsApprover || target.IsAdmin);

                await _repo.SaveAsync(employeeId, HttpContext.CurrentEmployeeId(), clean);
                return Ok(new { success = true, message = "Permissions saved." });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── DELETE api/permission/user/{employeeId} ───────────────────────
        // Removes custom permissions so the person goes back to their role defaults.
        [HttpDelete("user/{employeeId:int}")]
        [RequirePermission(PermissionModules.Users, PermissionActions.Edit)]
        public async Task<IActionResult> ResetUser(int employeeId)
        {
            try
            {
                var blocked = await CheckEditable(employeeId);
                if (blocked != null) return blocked;

                await _repo.ResetAsync(employeeId);
                return Ok(new { success = true, message = "Permissions reset to role defaults." });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        private async Task<IActionResult?> CheckEditable(int employeeId)
        {
            if (employeeId == HttpContext.CurrentEmployeeId())
                return BadRequest(new { success = false, message = "You cannot change your own permissions." });

            var target = await _permissions.GetForEmployeeAsync(employeeId);
            if (target == null)
                return NotFound(new { success = false, message = "Employee not found." });
            if (target.IsAdmin)
                return BadRequest(new { success = false, message = "Admins always have full access. Remove the Admin role in Employees to limit this person." });
            return null;
        }
    }
}
