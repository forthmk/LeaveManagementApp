using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Repository;
using TestProject.Security;

namespace TestProject.Controller
{
    [ApiController]
    [Route("api/employee")]
    public class EmployeeController : ControllerBase
    {
        private readonly IEmployeeRepository _repo;
        private readonly IPermissionService _permissions;

        public EmployeeController(IEmployeeRepository repo, IPermissionService permissions)
        {
            _repo = repo;
            _permissions = permissions;
        }

        // Never send password hashes back to the browser.
        private static EmployeeModel Safe(EmployeeModel e) { e.employee_Password = string.Empty; return e; }
        private static IEnumerable<EmployeeModel> Safe(IEnumerable<EmployeeModel> list) => list.Select(Safe).ToList();

        // ── POST api/employee/create ──────────────────────────────────────
        // Needs Employees > Add. The very first account (empty database) can be
        // created without logging in and is always made an Admin.
        [HttpPost("create")]
        public async Task<IActionResult> Create([FromBody] EmployeeModel employee)
        {
            try
            {
                bool isFirstUser = !(await _repo.GetAllEmployeesAsync()).Any();
                if (isFirstUser)
                {
                    employee.isAdmin = true;
                }
                else
                {
                    var me = await _permissions.GetForCurrentUserAsync(HttpContext);
                    if (me == null || !me.IsActive)
                        return Unauthorized(new { success = false, message = "You are not logged in." });
                    if (!me.Can(PermissionModules.Employees, PermissionActions.Add))
                        return StatusCode(403, new { success = false, message = "You do not have permission to add employees." });
                    if (employee.isAdmin && !me.IsAdmin)
                        return StatusCode(403, new { success = false, message = "Only an admin can create another admin." });
                }

                if (string.IsNullOrWhiteSpace(employee.employee_FullName))
                    return BadRequest(new { success = false, message = "Full name is required." });
                if (string.IsNullOrWhiteSpace(employee.employee_UserName))
                    return BadRequest(new { success = false, message = "Username is required." });
                if (string.IsNullOrWhiteSpace(employee.employee_Password))
                    return BadRequest(new { success = false, message = "Password is required." });

                var result = await _repo.CreateEmployeeAsync(employee);
                return Ok(new { success = true, data = Safe(result) });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── PUT api/employee/update ───────────────────────────────────────
        [HttpPut("update")]
        [RequirePermission(PermissionModules.Employees, PermissionActions.Edit)]
        public async Task<IActionResult> Update([FromBody] EmployeeModel employee)
        {
            try
            {
                if (employee.employee_Id <= 0)
                    return BadRequest(new { success = false, message = "Employee ID is required." });

                var me = await _permissions.GetForCurrentUserAsync(HttpContext);
                if (!me!.IsAdmin)
                {
                    var existing = await _repo.GetEmployeeByIdAsync(employee.employee_Id);
                    if (existing == null)
                        return NotFound(new { success = false, message = "Employee not found." });
                    if (existing.isAdmin || employee.isAdmin)
                        return StatusCode(403, new { success = false, message = "Only an admin can change an admin account or give the Admin role." });
                }

                var result = await _repo.UpdateEmployeeAsync(employee);
                return Ok(new { success = true, data = Safe(result) });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── GET api/employee/getAll ───────────────────────────────────────
        // Any logged-in user (the Team Calendar needs names and departments).
        [HttpGet("getAll")]
        [RequireLogin]
        public async Task<IActionResult> GetAll()
        {
            try
            {
                var result = await _repo.GetAllEmployeesAsync();
                return Ok(new { success = true, data = Safe(result) });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── GET api/employee/getById/{id} ─────────────────────────────────
        [HttpGet("getById/{id}")]
        [RequireLogin]
        public async Task<IActionResult> GetById(int id)
        {
            try
            {
                var result = await _repo.GetEmployeeByIdAsync(id);
                if (result == null)
                    return NotFound(new { success = false, message = "Employee not found." });
                return Ok(new { success = true, data = Safe(result) });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── PATCH api/employee/deactivate/{id} ────────────────────────────
        [HttpPatch("deactivate/{id}")]
        [RequirePermission(PermissionModules.Employees, PermissionActions.Delete)]
        public async Task<IActionResult> Deactivate(int id)
        {
            try
            {
                if (id == HttpContext.CurrentEmployeeId())
                    return BadRequest(new { success = false, message = "You cannot deactivate your own account." });

                var me = await _permissions.GetForCurrentUserAsync(HttpContext);
                if (!me!.IsAdmin)
                {
                    var existing = await _repo.GetEmployeeByIdAsync(id);
                    if (existing?.isAdmin == true)
                        return StatusCode(403, new { success = false, message = "Only an admin can deactivate an admin account." });
                }

                var result = await _repo.DeactivateEmployeeAsync(id);
                return Ok(new { success = true, data = Safe(result) });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── POST api/employee/login ───────────────────────────────────────
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest  request)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(request.userName) ||
                    string.IsNullOrWhiteSpace(request.password))
                    return BadRequest(new { success = false, message = "Username and password are required." });

                var employee = await _repo.LoginAsync(request.userName, request.password);
                if (employee == null)
                    return Unauthorized(new { success = false, message = "Invalid username or password." });

                if (!string.Equals(employee.employee_Status, "Active", StringComparison.OrdinalIgnoreCase))
                    return Unauthorized(new { success = false, message = "This account is deactivated. Please contact an admin." });

                // ── Store session ─────────────────────────────────────────
                HttpContext.Session.SetInt32("employee_Id",          employee.employee_Id);
                HttpContext.Session.SetString("employee_Role",       employee.employee_Role ?? "");
                HttpContext.Session.SetString("employee_Name",       employee.employee_FullName ?? "");
                HttpContext.Session.SetString("employee_Department", employee.employee_Department ?? "");
                HttpContext.Session.SetString("employee_UserName",   employee.employee_UserName ?? "");
                HttpContext.Session.SetString("employee_Code",       employee.employee_Code ?? "");
                HttpContext.Session.SetString("isAdmin",             employee.isAdmin.ToString());
                HttpContext.Session.SetString("isApprover",         employee.isApprover.ToString());

                return Ok(new { success = true, data = Safe(employee) });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── POST api/employee/logout ──────────────────────────────────────
        [HttpPost("logout")]
        public IActionResult Logout()
        {
            HttpContext.Session.Clear();
            return Ok(new { success = true, message = "Logged out successfully." });
        }

        // ── GET api/employee/session ──────────────────────────────────────
        [HttpGet("session")]
        public IActionResult GetSession()
        {
            var employeeId = HttpContext.Session.GetInt32("employee_Id");
            if (employeeId == null)
                return Unauthorized(new { success = false, message = "No active session." });

            return Ok(new
            {
                success             = true,
                employee_Id         = employeeId,
                role                = HttpContext.Session.GetString("employee_Role"),
                name                = HttpContext.Session.GetString("employee_Name"),
                employee_Department = HttpContext.Session.GetString("employee_Department"),
                employee_UserName   = HttpContext.Session.GetString("employee_UserName"),
                employee_Code       = HttpContext.Session.GetString("employee_Code"),
                isAdmin             = HttpContext.Session.GetString("isAdmin"),
                isApprover          = HttpContext.Session.GetString("isApprover")
            });
        }

        // ── GET api/employee/nextCode ─────────────────────────────────────
        [HttpGet("nextCode")]
        [RequireLogin]
        public async Task<IActionResult> GetNextCode()
        {
            try
            {
                var code = await _repo.GetNextEmployeeCodeAsync();
                return Ok(new { success = true, data = code });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpPost("check-username")]
        [RequireLogin]
        public async Task<IActionResult> CheckUsername([FromBody] CheckUsernameRequest request)
        {
            try
            {
                var isDuplicate = await _repo.IsUsernameTakenAsync(
                    request.employee_UserName,request.employee_Id ?? 0);
                return Ok(new{success = true,isDuplicate = isDuplicate});
            }
            catch (Exception ex){return BadRequest(new{success = false,message = ex.Message});}
        }
    }
}
