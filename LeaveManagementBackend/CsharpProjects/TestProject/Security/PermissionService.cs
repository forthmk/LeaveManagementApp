using TestProject.Models;
using TestProject.Repository;

namespace TestProject.Security
{
    // The permissions one logged-in person actually has right now.
    public class EffectivePermissions
    {
        public int EmployeeId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public bool IsAdmin { get; set; }
        public bool IsApprover { get; set; }
        public bool IsActive { get; set; }
        public bool IsCustom { get; set; }
        public Dictionary<string, ModulePermissionModel> Modules { get; set; } = new();

        public bool Can(string module, string action = PermissionActions.View)
        {
            if (!IsActive) return false;
            if (!Modules.TryGetValue(module, out var p) || !p.can_Access) return false;
            if (action == PermissionActions.Access) return true;
            return p.Get(action);
        }
    }

    public interface IPermissionService
    {
        Task<EffectivePermissions?> GetForEmployeeAsync(int employeeId);
        Task<EffectivePermissions?> GetForCurrentUserAsync(HttpContext http);
        Task<List<ModuleModel>> GetModulesAsync();
        List<ModulePermissionModel> RoleDefaults(bool isAdmin, bool isApprover, IEnumerable<ModuleModel> modules);
        List<ModulePermissionModel> Normalize(IEnumerable<ModulePermissionModel> input, IEnumerable<ModuleModel> modules, bool isApproverOrAdmin);
    }

    public class PermissionService : IPermissionService
    {
        private const string ItemsKey = "__effectivePermissions";
        private readonly IPermissionRepository _repo;
        private List<ModuleModel>? _modules;

        public PermissionService(IPermissionRepository repo) { _repo = repo; }

        // What each role gets when an admin has not set custom permissions.
        // This matches how the app behaved before permissions existed.
        private static readonly Dictionary<string, string[]> EmployeeDefaults = new()
        {
            [PermissionModules.TeamCalendar]  = new[] { PermissionActions.View },
            [PermissionModules.LeaveBalances] = new[] { PermissionActions.View },
            [PermissionModules.MyRequests]    = new[] { PermissionActions.View, PermissionActions.Add, PermissionActions.Cancel },
        };

        private static readonly Dictionary<string, string[]> ApproverExtras = new()
        {
            [PermissionModules.LeaveBalances] = new[] { PermissionActions.View, PermissionActions.Add },
            [PermissionModules.AllRequests] = new[] { PermissionActions.View, PermissionActions.Approve, PermissionActions.Reject },
            [PermissionModules.Reports]     = new[] { PermissionActions.View, PermissionActions.Export },
        };

        public async Task<List<ModuleModel>> GetModulesAsync()
        {
            _modules ??= (await _repo.GetModulesAsync()).ToList();
            return _modules;
        }

        public List<ModulePermissionModel> RoleDefaults(bool isAdmin, bool isApprover, IEnumerable<ModuleModel> modules)
        {
            var result = new List<ModulePermissionModel>();
            foreach (var m in modules)
            {
                string[] granted;
                if (isAdmin) granted = m.actions;
                else if (isApprover && ApproverExtras.TryGetValue(m.module_Key, out var a)) granted = a;
                else if (EmployeeDefaults.TryGetValue(m.module_Key, out var e)) granted = e;
                else granted = Array.Empty<string>();

                var p = new ModulePermissionModel { module_Key = m.module_Key, can_Access = granted.Length > 0 };
                foreach (var action in granted.Where(x => m.actions.Contains(x))) p.Set(action, true);
                result.Add(p);
            }
            return result;
        }

        // Cleans what the dialog sends: unknown modules dropped, actions a module
        // does not have are cleared, no access = nothing else, access = can view.
        public List<ModulePermissionModel> Normalize(IEnumerable<ModulePermissionModel> input, IEnumerable<ModuleModel> modules, bool isApproverOrAdmin)
        {
            var byKey = input.GroupBy(x => x.module_Key).ToDictionary(g => g.Key, g => g.Last());
            var result = new List<ModulePermissionModel>();
            foreach (var m in modules)
            {
                byKey.TryGetValue(m.module_Key, out var src);
                var p = new ModulePermissionModel { module_Key = m.module_Key };
                bool access = src?.can_Access == true && (!m.module_RequiresApprover || isApproverOrAdmin);
                p.can_Access = access;
                if (access)
                {
                    foreach (var action in m.actions) p.Set(action, src!.Get(action));
                    if (m.actions.Contains(PermissionActions.View)) p.can_View = true;
                }
                result.Add(p);
            }
            return result;
        }

        public async Task<EffectivePermissions?> GetForEmployeeAsync(int employeeId)
        {
            var (owner, rows) = await _repo.GetByEmployeeAsync(employeeId);
            if (owner == null) return null;

            var modules = await GetModulesAsync();
            var eff = new EffectivePermissions
            {
                EmployeeId = owner.employee_Id,
                FullName   = owner.employee_FullName,
                Role       = owner.employee_Role,
                IsAdmin    = owner.isAdmin,
                IsApprover = owner.isApprover,
                IsActive   = string.Equals(owner.employee_Status, "Active", StringComparison.OrdinalIgnoreCase),
                IsCustom   = !owner.isAdmin && rows.Count > 0,
            };

            var list = eff.IsAdmin || rows.Count == 0
                ? RoleDefaults(owner.isAdmin, owner.isApprover, modules)
                : Normalize(rows, modules, owner.isApprover || owner.isAdmin);

            eff.Modules = list.ToDictionary(x => x.module_Key);
            return eff;
        }

        public async Task<EffectivePermissions?> GetForCurrentUserAsync(HttpContext http)
        {
            if (http.Items.TryGetValue(ItemsKey, out var cached)) return cached as EffectivePermissions;
            var id = http.Session.GetInt32("employee_Id");
            var eff = id == null ? null : await GetForEmployeeAsync(id.Value);
            http.Items[ItemsKey] = eff;
            return eff;
        }
    }

    public static class HttpContextUserExtensions
    {
        // The logged-in employee's id from the server session (never trust ids sent by the browser).
        public static int CurrentEmployeeId(this HttpContext http) =>
            http.Session.GetInt32("employee_Id") ?? 0;
    }
}
