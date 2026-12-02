using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using TestProject.Models;

namespace TestProject.Security
{
    /// <summary>
    /// Blocks the request unless the logged-in user has the given permission.
    /// Example: [RequirePermission(PermissionModules.Holidays, PermissionActions.Add)]
    /// Several attributes on one endpoint must ALL pass.
    /// </summary>
    [AttributeUsage(AttributeTargets.Method | AttributeTargets.Class, AllowMultiple = true)]
    public class RequirePermissionAttribute : Attribute, IAsyncAuthorizationFilter
    {
        public string? Module { get; }
        public string Action { get; }

        public RequirePermissionAttribute(string module, string action = PermissionActions.View)
        {
            Module = module;
            Action = action;
        }

        protected RequirePermissionAttribute() { Module = null; Action = PermissionActions.Access; }

        public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
        {
            var http = context.HttpContext;
            var service = http.RequestServices.GetRequiredService<IPermissionService>();
            var perms = await service.GetForCurrentUserAsync(http);

            if (perms == null || !perms.IsActive)
            {
                if (perms != null) http.Session.Clear(); // deactivated while logged in
                context.Result = new UnauthorizedObjectResult(new { success = false, message = "You are not logged in." });
                return;
            }

            if (Module != null && !perms.Can(Module, Action))
            {
                context.Result = new ObjectResult(new
                {
                    success = false,
                    message = "You do not have permission to do this. Ask an admin to grant access."
                }) { StatusCode = StatusCodes.Status403Forbidden };
            }
        }
    }

    /// <summary>Only requires an active, logged-in user.</summary>
    [AttributeUsage(AttributeTargets.Method | AttributeTargets.Class)]
    public class RequireLoginAttribute : RequirePermissionAttribute
    {
        public RequireLoginAttribute() : base() { }
    }
}
