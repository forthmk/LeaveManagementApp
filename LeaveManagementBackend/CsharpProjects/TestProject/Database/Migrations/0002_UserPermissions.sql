/* =====================================================================
   0002 - USER PERMISSIONS  (Users page / Grant Permission dialog)
   ---------------------------------------------------------------------
   Adds the permission tables, seeds the module list and creates
   sp_CRUD_UserPermissions. Written so it is safe on a database where
   the old permissions-update.sql was already run by hand.

   How permissions work:
   - Admins (isAdmin = 1) always have full access.
   - Someone with NO rows in tbl_UserPermission uses the defaults for
     their role (Employee / Approver), the same as before this feature.
   - Once an admin saves permissions for someone, those rows are used.
   ===================================================================== */
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

/****** Object:  Table [dbo].[tbl_Module] ******/
IF OBJECT_ID(N'[dbo].[tbl_Module]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[tbl_Module](
        [module_Id] [int] IDENTITY(1,1) NOT NULL,
        [module_Key] [nvarchar](50) NOT NULL,
        [module_Name] [nvarchar](100) NOT NULL,
        [module_Description] [nvarchar](250) NULL,
        [module_Actions] [nvarchar](100) NOT NULL,          -- e.g. 'View,Add,Edit,Delete'
        [module_RequiresApprover] [bit] NOT NULL DEFAULT ((0)), -- only Approvers/Admins can use it
        [module_SortOrder] [int] NOT NULL DEFAULT ((0)),
        [module_Status] [nvarchar](20) NOT NULL DEFAULT ('Active'),
        [createdAt] [datetime2](7) NULL DEFAULT (getutcdate()),
    PRIMARY KEY CLUSTERED ([module_Id] ASC),
    UNIQUE NONCLUSTERED ([module_Key] ASC)
    ) ON [PRIMARY]
END
GO

/****** Object:  Table [dbo].[tbl_UserPermission] ******/
IF OBJECT_ID(N'[dbo].[tbl_UserPermission]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[tbl_UserPermission](
        [permission_Id] [int] IDENTITY(1,1) NOT NULL,
        [employee_Id] [int] NOT NULL,
        [module_Key] [nvarchar](50) NOT NULL,
        [can_Access] [bit] NOT NULL DEFAULT ((0)),
        [can_View] [bit] NOT NULL DEFAULT ((0)),
        [can_Add] [bit] NOT NULL DEFAULT ((0)),
        [can_Edit] [bit] NOT NULL DEFAULT ((0)),
        [can_Delete] [bit] NOT NULL DEFAULT ((0)),
        [can_Approve] [bit] NOT NULL DEFAULT ((0)),
        [can_Reject] [bit] NOT NULL DEFAULT ((0)),
        [can_Export] [bit] NOT NULL DEFAULT ((0)),
        [can_Cancel] [bit] NOT NULL DEFAULT ((0)),
        [updatedBy_EmployeeId] [int] NULL,
        [createdAt] [datetime2](7) NULL DEFAULT (getutcdate()),
        [updatedAt] [datetime2](7) NULL DEFAULT (getutcdate()),
    PRIMARY KEY CLUSTERED ([permission_Id] ASC),
    CONSTRAINT [UQ_UserPermission_Employee_Module] UNIQUE NONCLUSTERED ([employee_Id] ASC, [module_Key] ASC),
    CONSTRAINT [FK_UserPermission_Employee] FOREIGN KEY ([employee_Id]) REFERENCES [dbo].[employees_Table] ([employee_Id]),
    CONSTRAINT [FK_UserPermission_Module] FOREIGN KEY ([module_Key]) REFERENCES [dbo].[tbl_Module] ([module_Key])
    ) ON [PRIMARY]
END
GO

/****** Seed the modules (adds missing ones, refreshes names/actions) ******/
MERGE [dbo].[tbl_Module] AS target
USING (VALUES
    (N'teamCalendar',  N'Team Calendar',            N'Home page with the team leave calendar',          N'View',                     0, 10),
    (N'leaveBalances', N'Leave Balances',           N'View = own balance. Add = see everyone and assign credits', N'View,Add',                 0, 20),
    (N'myRequests',    N'My Requests',              N'File and cancel your own leave',                  N'View,Add,Cancel',          0, 30),
    (N'allRequests',   N'All Requests & Approvals', N'Review, approve and reject team leave requests',  N'View,Approve,Reject',      1, 40),
    (N'reports',       N'Reports',                  N'Leave reports and CSV export',                    N'View,Export',              0, 50),
    (N'employees',     N'Employees',                N'Manage employee records and approvers',          N'View,Add,Edit,Delete',     0, 60),
    (N'leaveTypes',    N'Leave Types',              N'Manage leave categories',                         N'View,Add,Edit,Delete',     0, 70),
    (N'holidays',      N'Holidays',                 N'Manage the holiday list',                         N'View,Add,Edit,Delete',     0, 80),
    (N'users',         N'Users & Permissions',      N'See users and grant permissions',                 N'View,Edit',                0, 90)
) AS source (module_Key, module_Name, module_Description, module_Actions, module_RequiresApprover, module_SortOrder)
ON target.module_Key = source.module_Key
WHEN MATCHED THEN UPDATE SET
    module_Name             = source.module_Name,
    module_Description      = source.module_Description,
    module_Actions          = source.module_Actions,
    module_RequiresApprover = source.module_RequiresApprover,
    module_SortOrder        = source.module_SortOrder
WHEN NOT MATCHED THEN INSERT
    (module_Key, module_Name, module_Description, module_Actions, module_RequiresApprover, module_SortOrder, module_Status, createdAt)
    VALUES (source.module_Key, source.module_Name, source.module_Description, source.module_Actions,
            source.module_RequiresApprover, source.module_SortOrder, 'Active', GETUTCDATE());
GO

/****** Object:  StoredProcedure [dbo].[sp_CRUD_UserPermissions] ******/
CREATE OR ALTER PROCEDURE [dbo].[sp_CRUD_UserPermissions]
(
    @Operation NVARCHAR(30),
    @employee_Id INT = NULL,
    @actorEmployee_Id INT = NULL,
    @PermissionsJson NVARCHAR(MAX) = NULL,
    @ErrorMessage NVARCHAR(500) = NULL OUTPUT
)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    BEGIN TRY

    -- ================= LIST_MODULES =================
    IF @Operation = 'LIST_MODULES'
    BEGIN
        SELECT module_Id, module_Key, module_Name, module_Description,
               module_Actions, module_RequiresApprover, module_SortOrder
        FROM dbo.tbl_Module
        WHERE module_Status = 'Active'
        ORDER BY module_SortOrder, module_Name;
    END

    -- ================= LIST_USERS (Users page) =================
    ELSE IF @Operation = 'LIST_USERS'
    BEGIN
        SELECT
            e.employee_Id,
            e.employee_FullName,
            e.employee_Code,
            e.employee_Department,
            e.employee_Role,
            ISNULL(e.isAdmin, 0)    AS isAdmin,
            ISNULL(e.isApprover, 0) AS isApprover,
            e.employee_UserName,
            e.employee_Status,
            COALESCE(e.createdAt, e.created_at) AS createdAt,
            CAST(CASE WHEN EXISTS (SELECT 1 FROM dbo.tbl_UserPermission up
                                   WHERE up.employee_Id = e.employee_Id)
                      THEN 1 ELSE 0 END AS BIT) AS hasCustomPermissions
        FROM dbo.employees_Table e
        ORDER BY e.employee_FullName;
    END

    -- ================= GET_BY_EMPLOYEE =================
    -- Result 1: the employee (role flags + status)
    -- Result 2: their saved permission rows (empty = role defaults)
    ELSE IF @Operation = 'GET_BY_EMPLOYEE'
    BEGIN
        IF @employee_Id IS NULL
        BEGIN SET @ErrorMessage = 'Employee ID is required.'; RETURN -1; END

        SELECT employee_Id, employee_FullName, employee_Role,
               ISNULL(isAdmin, 0) AS isAdmin, ISNULL(isApprover, 0) AS isApprover,
               employee_Status
        FROM dbo.employees_Table
        WHERE employee_Id = @employee_Id;

        SELECT module_Key, can_Access, can_View, can_Add, can_Edit, can_Delete,
               can_Approve, can_Reject, can_Export, can_Cancel
        FROM dbo.tbl_UserPermission
        WHERE employee_Id = @employee_Id;
    END

    -- ================= SAVE (replace all rows for one employee) =================
    -- @PermissionsJson: [{"module_Key":"holidays","can_Access":true,"can_View":true,...}, ...]
    ELSE IF @Operation = 'SAVE'
    BEGIN
        IF @employee_Id IS NULL
        BEGIN SET @ErrorMessage = 'Employee ID is required.'; RETURN -1; END

        IF NOT EXISTS (SELECT 1 FROM dbo.employees_Table WHERE employee_Id = @employee_Id)
        BEGIN SET @ErrorMessage = 'Employee not found.'; RETURN -1; END

        IF @PermissionsJson IS NULL OR ISJSON(@PermissionsJson) = 0
        BEGIN SET @ErrorMessage = 'Permissions are required.'; RETURN -1; END

        BEGIN TRANSACTION;

        DELETE FROM dbo.tbl_UserPermission WHERE employee_Id = @employee_Id;

        INSERT INTO dbo.tbl_UserPermission
            (employee_Id, module_Key, can_Access, can_View, can_Add, can_Edit, can_Delete,
             can_Approve, can_Reject, can_Export, can_Cancel, updatedBy_EmployeeId, createdAt, updatedAt)
        SELECT
            @employee_Id, j.module_Key,
            ISNULL(j.can_Access, 0),  ISNULL(j.can_View, 0),   ISNULL(j.can_Add, 0),
            ISNULL(j.can_Edit, 0),    ISNULL(j.can_Delete, 0), ISNULL(j.can_Approve, 0),
            ISNULL(j.can_Reject, 0),  ISNULL(j.can_Export, 0), ISNULL(j.can_Cancel, 0),
            @actorEmployee_Id, GETUTCDATE(), GETUTCDATE()
        FROM OPENJSON(@PermissionsJson)
        WITH (
            module_Key  NVARCHAR(50) '$.module_Key',
            can_Access  BIT '$.can_Access',
            can_View    BIT '$.can_View',
            can_Add     BIT '$.can_Add',
            can_Edit    BIT '$.can_Edit',
            can_Delete  BIT '$.can_Delete',
            can_Approve BIT '$.can_Approve',
            can_Reject  BIT '$.can_Reject',
            can_Export  BIT '$.can_Export',
            can_Cancel  BIT '$.can_Cancel'
        ) j
        INNER JOIN dbo.tbl_Module m ON m.module_Key = j.module_Key;

        COMMIT TRANSACTION;

        SELECT module_Key, can_Access, can_View, can_Add, can_Edit, can_Delete,
               can_Approve, can_Reject, can_Export, can_Cancel
        FROM dbo.tbl_UserPermission
        WHERE employee_Id = @employee_Id;
    END

    -- ================= RESET (back to role defaults) =================
    ELSE IF @Operation = 'RESET'
    BEGIN
        IF @employee_Id IS NULL
        BEGIN SET @ErrorMessage = 'Employee ID is required.'; RETURN -1; END

        DELETE FROM dbo.tbl_UserPermission WHERE employee_Id = @employee_Id;
    END

    ELSE
    BEGIN SET @ErrorMessage = 'Invalid operation'; RETURN -1; END

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        SET @ErrorMessage = ERROR_MESSAGE(); RETURN -1;
    END CATCH
    RETURN 0;
END;
GO
