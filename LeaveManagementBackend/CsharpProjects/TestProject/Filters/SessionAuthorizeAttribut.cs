// Filters/SessionAuthorizeAttribute.cs
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

[AttributeUsage(AttributeTargets.Method | AttributeTargets.Class)]
public class SessionAuthorizeAttribute : Attribute, IAuthorizationFilter
{
    private readonly string[] _allowedRoles;

    public SessionAuthorizeAttribute(params string[] roles)
    {
        _allowedRoles = roles;
    }

    public void OnAuthorization(AuthorizationFilterContext context)
    {
        // Check if session exists
        var session = context.HttpContext.Session;
        var sessionRole = session.GetString("employee_Role");
        var sessionUser = session.GetString("employee_UserName"); // capital N

        // No session = not logged in
        if (string.IsNullOrEmpty(sessionUser) || string.IsNullOrEmpty(sessionRole))
        {
            context.Result = new UnauthorizedObjectResult(new
            {
                success = false,
                message = "You are not logged in"
            });
            return;
        }

        // Check if role is allowed
        if (_allowedRoles.Length > 0 && !_allowedRoles.Contains(sessionRole))
        {
            context.Result = new ObjectResult(new
            {
                success = false,
                message = $"Access denied. Required role: {string.Join(" or ", _allowedRoles)}"
            })
            {
                StatusCode = 403
            };
            return;
        }
    }
}