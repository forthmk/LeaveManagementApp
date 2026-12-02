namespace TestProject.Models
{
    // One row of tbl_Module: a page/area of the app that can be granted.
    public class ModuleModel
    {
        public int module_Id { get; set; }
        public string module_Key { get; set; } = string.Empty;
        public string module_Name { get; set; } = string.Empty;
        public string? module_Description { get; set; }
        public string module_Actions { get; set; } = string.Empty; // "View,Add,Edit,Delete"
        public bool module_RequiresApprover { get; set; }
        public int module_SortOrder { get; set; }

        public string[] actions => module_Actions
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
    }

    // One row of tbl_UserPermission (also the shape the frontend sends/receives).
    public class ModulePermissionModel
    {
        public string module_Key { get; set; } = string.Empty;
        public bool can_Access { get; set; }
        public bool can_View { get; set; }
        public bool can_Add { get; set; }
        public bool can_Edit { get; set; }
        public bool can_Delete { get; set; }
        public bool can_Approve { get; set; }
        public bool can_Reject { get; set; }
        public bool can_Export { get; set; }
        public bool can_Cancel { get; set; }

        public bool Get(string action) => action switch
        {
            PermissionActions.View    => can_View,
            PermissionActions.Add     => can_Add,
            PermissionActions.Edit    => can_Edit,
            PermissionActions.Delete  => can_Delete,
            PermissionActions.Approve => can_Approve,
            PermissionActions.Reject  => can_Reject,
            PermissionActions.Export  => can_Export,
            PermissionActions.Cancel  => can_Cancel,
            _ => false
        };

        public void Set(string action, bool value)
        {
            switch (action)
            {
                case PermissionActions.View:    can_View = value; break;
                case PermissionActions.Add:     can_Add = value; break;
                case PermissionActions.Edit:    can_Edit = value; break;
                case PermissionActions.Delete:  can_Delete = value; break;
                case PermissionActions.Approve: can_Approve = value; break;
                case PermissionActions.Reject:  can_Reject = value; break;
                case PermissionActions.Export:  can_Export = value; break;
                case PermissionActions.Cancel:  can_Cancel = value; break;
            }
        }
    }

    public static class PermissionActions
    {
        public const string Access  = "Access";
        public const string View    = "View";
        public const string Add     = "Add";
        public const string Edit    = "Edit";
        public const string Delete  = "Delete";
        public const string Approve = "Approve";
        public const string Reject  = "Reject";
        public const string Export  = "Export";
        public const string Cancel  = "Cancel";
    }

    public static class PermissionModules
    {
        public const string TeamCalendar  = "teamCalendar";
        public const string LeaveBalances = "leaveBalances";
        public const string MyRequests    = "myRequests";
        public const string AllRequests   = "allRequests";
        public const string Reports       = "reports";
        public const string Employees     = "employees";
        public const string LeaveTypes    = "leaveTypes";
        public const string Holidays      = "holidays";
        public const string Users         = "users";
    }

    // Employee row as returned by sp_CRUD_UserPermissions GET_BY_EMPLOYEE.
    public class PermissionOwnerModel
    {
        public int employee_Id { get; set; }
        public string employee_FullName { get; set; } = string.Empty;
        public string employee_Role { get; set; } = string.Empty;
        public bool isAdmin { get; set; }
        public bool isApprover { get; set; }
        public string employee_Status { get; set; } = string.Empty;
    }

    // A row on the Users page.
    public class UserListItemModel
    {
        public int employee_Id { get; set; }
        public string employee_FullName { get; set; } = string.Empty;
        public string employee_Code { get; set; } = string.Empty;
        public string employee_Department { get; set; } = string.Empty;
        public string employee_Role { get; set; } = string.Empty;
        public bool isAdmin { get; set; }
        public bool isApprover { get; set; }
        public string employee_UserName { get; set; } = string.Empty;
        public string employee_Status { get; set; } = string.Empty;
        public DateTime? createdAt { get; set; }
        public bool hasCustomPermissions { get; set; }
    }

    // What the Grant Permission dialog loads for one user.
    public class UserPermissionsResponse
    {
        public int employee_Id { get; set; }
        public string employee_FullName { get; set; } = string.Empty;
        public string employee_Role { get; set; } = string.Empty;
        public bool isAdmin { get; set; }
        public bool isApprover { get; set; }
        public bool isCustom { get; set; }      // false = using role defaults
        public bool isEditable { get; set; }    // false for admins (always full access)
        public List<ModulePermissionModel> permissions { get; set; } = new();
    }

    public class SaveUserPermissionsRequest
    {
        public List<ModulePermissionModel> permissions { get; set; } = new();
    }
}
