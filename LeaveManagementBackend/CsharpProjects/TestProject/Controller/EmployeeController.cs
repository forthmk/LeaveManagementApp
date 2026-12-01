using Microsoft.AspNetCore.Mvc;
using TestProject.Models;
using TestProject.Repository;

namespace TestProject.Controller
{
    [ApiController]
    [Route("api/employee")]
    public class EmployeeController : ControllerBase
    {
        private readonly IEmployeeRepository _repo;

        public EmployeeController(IEmployeeRepository repo) { _repo = repo; }

        // ── POST api/employee/create ──────────────────────────────────────
        [HttpPost("create")]
        public async Task<IActionResult> Create([FromBody] EmployeeModel employee)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(employee.employee_FullName))
                    return BadRequest(new { success = false, message = "Full name is required." });
                if (string.IsNullOrWhiteSpace(employee.employee_UserName))
                    return BadRequest(new { success = false, message = "Username is required." });
                if (string.IsNullOrWhiteSpace(employee.employee_Password))
                    return BadRequest(new { success = false, message = "Password is required." });

                var result = await _repo.CreateEmployeeAsync(employee);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── PUT api/employee/update ───────────────────────────────────────
        [HttpPut("update")]
        public async Task<IActionResult> Update([FromBody] EmployeeModel employee)
        {
            try
            {
                if (employee.employee_Id <= 0)
                    return BadRequest(new { success = false, message = "Employee ID is required." });

                var result = await _repo.UpdateEmployeeAsync(employee);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── GET api/employee/getAll ───────────────────────────────────────
        [HttpGet("getAll")]
        public async Task<IActionResult> GetAll()
        {
            try
            {
                var result = await _repo.GetAllEmployeesAsync();
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── GET api/employee/getById/{id} ─────────────────────────────────
        [HttpGet("getById/{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            try
            {
                var result = await _repo.GetEmployeeByIdAsync(id);
                if (result == null)
                    return NotFound(new { success = false, message = "Employee not found." });
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── PATCH api/employee/deactivate/{id} ────────────────────────────
        [HttpPatch("deactivate/{id}")]
        public async Task<IActionResult> Deactivate(int id)
        {
            try
            {
                var result = await _repo.DeactivateEmployeeAsync(id);
                return Ok(new { success = true, data = result });
            }
            catch (Exception ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        // ── POST api/employee/login ───────────────────────────────────────
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest  request)
        {
            Console.WriteLine($"=== LOGIN DEBUG ===");
         Console.WriteLine($"UserName received: '{request.userName}'");
    Console.WriteLine($"Password received: '{request.password}'");

            try
            {
                if (string.IsNullOrWhiteSpace(request.userName) ||
                    string.IsNullOrWhiteSpace(request.password))
                    return BadRequest(new { success = false, message = "Username and password are required." });

                var employee = await _repo.LoginAsync(request.userName, request.password);
                if (employee == null)
                    return Unauthorized(new { success = false, message = "Invalid username or password." });

                // ── Store session ─────────────────────────────────────────
                HttpContext.Session.SetInt32("employee_Id",          employee.employee_Id);
                HttpContext.Session.SetString("employee_Role",       employee.employee_Role ?? "");
                HttpContext.Session.SetString("employee_Name",       employee.employee_FullName ?? "");
                HttpContext.Session.SetString("employee_Department", employee.employee_Department ?? "");
                HttpContext.Session.SetString("employee_UserName",   employee.employee_UserName ?? "");
                HttpContext.Session.SetString("employee_Code",       employee.employee_Code ?? "");
                HttpContext.Session.SetString("isAdmin",             employee.isAdmin.ToString());
                HttpContext.Session.SetString("isApprover",         employee.isApprover.ToString());

                return Ok(new { success = true, data = employee });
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
        public async Task<IActionResult> CheckUsername([FromBody] CheckUsernameRequest request)
        {
            try
            {
                var isDuplicate = await _repo.IsUsernameTakenAsync(
                    request.employee_UserName,request.employee_Id ?? 0);
                    return Ok(new{success = true,isDuplicate = isDuplicate});


                
            }catch (Exception ex){return BadRequest(new{success = false,message = ex.Message});
            }
        }



    }
}