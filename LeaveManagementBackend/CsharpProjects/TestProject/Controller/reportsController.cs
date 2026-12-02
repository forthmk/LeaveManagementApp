using Microsoft.AspNetCore.Mvc;
using System.Text;
using TestProject.Models;
using TestProject.Repository;
using TestProject.Security;

namespace TestProject.Controller
{
    [ApiController]
    [Route("api/reports")]
    public class reportsController : ControllerBase
    {
        private readonly IReportsRepository _repo;
        public reportsController(IReportsRepository repo) { _repo = repo; }

        [HttpGet("summary")]
        [RequirePermission(PermissionModules.Reports, PermissionActions.View)]
        public async Task<IActionResult> GetSummary([FromQuery] int year = 0)
        {
            if (year == 0) year = DateTime.UtcNow.Year;
            var data = await _repo.GetSummaryAsync(year);
            return Ok(new { success = true, data });
        }

        [HttpGet("by-type")]
        [RequirePermission(PermissionModules.Reports, PermissionActions.View)]
        public async Task<IActionResult> GetByType([FromQuery] int year = 0)
        {
            if (year == 0) year = DateTime.UtcNow.Year;
            var data = await _repo.GetByTypeAsync(year);
            return Ok(new { success = true, data });
        }

        [HttpGet("by-department")]
        [RequirePermission(PermissionModules.Reports, PermissionActions.View)]
        public async Task<IActionResult> GetByDepartment([FromQuery] int year = 0)
        {
            if (year == 0) year = DateTime.UtcNow.Year;
            var data = await _repo.GetByDepartmentAsync(year);
            return Ok(new { success = true, data });
        }

        [HttpGet("detail")]
        [RequirePermission(PermissionModules.Reports, PermissionActions.View)]
        public async Task<IActionResult> GetDetail([FromQuery] int year = 0, [FromQuery] string? department = null)
        {
            if (year == 0) year = DateTime.UtcNow.Year;
            var data = await _repo.GetDetailAsync(year, department);
            return Ok(new { success = true, data });
        }

        [HttpGet("export-csv")]
        [RequirePermission(PermissionModules.Reports, PermissionActions.Export)]
        public async Task<IActionResult> ExportCsv([FromQuery] int year = 0, [FromQuery] string? department = null)
        {
            if (year == 0) year = DateTime.UtcNow.Year;
            var data = await _repo.GetDetailAsync(year, department);

            var sb = new StringBuilder();
            sb.AppendLine("Employee,Department,VL Credits,VL Used,VL Left,SL Credits,SL Used,SL Left,Total Days Used");
            foreach (var r in data)
                sb.AppendLine($"{r.employee_FullName},{r.employee_Department},{r.vl_Credits},{r.vl_Used},{r.vl_Left},{r.sl_Credits},{r.sl_Used},{r.sl_Left},{r.total_DaysUsed}");

            var bytes = Encoding.UTF8.GetBytes(sb.ToString());
            return File(bytes, "text/csv", $"leave-report-{year}.csv");
        }
    }
}