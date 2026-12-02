# Leave Management App

Full-stack leave management system.

- `LeaveManagementBackend/` – ASP.NET Core Web API (.NET 10, Dapper, SQL Server)
- `LeaveManagementFrontend/leave-management-frontend/` – Angular frontend
- `LeaveManagementBackend/CsharpProjects/TestProject/Database/Migrations/` – the database schema and
  stored procedures, as numbered migration files that the backend applies automatically
- `sample-data/` – sample holiday upload file and report export

## Running locally

1. Make sure SQL Server is running. Set the connection string in
   `LeaveManagementBackend/CsharpProjects/TestProject/appsettings.json`
   (defaults to `Server=.\SQLEXPRESS;Database=LeaveManagementDB;Trusted_Connection=True`).
2. Backend: `cd LeaveManagementBackend/CsharpProjects/TestProject && dotnet run`
   On startup the backend creates `LeaveManagementDB` if it does not exist and applies any new
   migrations. There is no SQL script to run by hand.
3. Frontend: `cd LeaveManagementFrontend/leave-management-frontend && npm install && npm start`

For deployment, provide the production connection string through an environment variable
(`ConnectionStrings__DefaultConnection`) instead of committing it.

## Users & permissions

Admins can open **Management → Users**, click **Edit** on a person and choose, per page,
whether they get access and which actions they can do (View / Add / Edit / Delete,
Approve / Reject, Export, ...). Click **Save Permissions** to apply.

- Admins always have full access (to limit someone, remove their Admin role in Employees).
- People nobody has customised use their role's defaults, which match how the app worked before:
  employees get Team Calendar, Leave Balances and My Requests; approvers also get
  All Requests (approve/reject), Reports and balance assignment.
- **Reset to role defaults** in the dialog removes someone's custom permissions.
- The backend checks these permissions on every API call, so hiding a button is not the only protection.
- If the database is empty, the first account created through `POST /api/employee/create`
  becomes an Admin and can be created without logging in. After that, adding employees needs
  the Employees → Add permission.

Existing database? Nothing to do: the permission tables are added by migration `0002_UserPermissions.sql`
the next time the backend starts.

## Database migrations

Every database change (new table, new column, changed stored procedure, seed data) is a numbered
`.sql` file in `LeaveManagementBackend/CsharpProjects/TestProject/Database/Migrations/`:

```
0001_Baseline.sql          the original tables and stored procedures
0002_UserPermissions.sql   user permission tables
0003_...                   your next change
```

Each file runs **once**, in number order. The database remembers which files have run in the
`dbo.SchemaVersions` table, so restarting the backend never runs a file twice.

### Commands

Run these from `LeaveManagementBackend/CsharpProjects/TestProject`:

| Command | What it does |
| --- | --- |
| `dotnet run` | Starts the backend. Applies new migrations first. |
| `dotnet run -- db:migrate` | Applies new migrations, then exits (does not start the API). |
| `dotnet run -- db:status` | Lists which migrations are applied and which are still pending. |
| `dotnet run -- db:new "Add phone column"` | Creates the next numbered file, e.g. `0003_AddPhoneColumn.sql`. |

### Making a database change

1. `dotnet run -- db:new "Add phone column"`
2. Open the new file and write the SQL, for example:
   ```sql
   ALTER TABLE dbo.employees_Table ADD employee_Phone NVARCHAR(30) NULL;
   GO
   CREATE OR ALTER PROCEDURE dbo.sp_CRUD_Employees
   ...
   ```
   Put `GO` on its own line between statements that must run separately (always before
   `CREATE OR ALTER PROCEDURE`).
3. Start the backend (or run `dotnet run -- db:migrate`). The change is applied and recorded.
4. Commit the file. Everyone else gets the change the next time they start the backend.

Rules:
- **Never edit a migration that has already run.** It will not run again. Add a new file instead.
- To change a stored procedure, copy the whole procedure into a new migration as
  `CREATE OR ALTER PROCEDURE`.
- Each file runs inside a transaction: if it fails, that file's changes are rolled back and the
  backend does not start, so you can fix the file and start again.
- To turn off automatic migrations on startup (for example on a server where you run
  `db:migrate` yourself), set `Database:MigrateOnStartup` to `false` in `appsettings.json`.

Already had a database made with the old `script.sql`? The first time the backend starts it sees
the existing tables, marks `0001_Baseline.sql` as done without running it, and only applies the
newer migrations. Your data is not touched.

### Looking at the data in HeidiSQL

You don't need to import any SQL file into HeidiSQL. The backend creates and updates the database;
HeidiSQL just connects to the same SQL Server:

1. In HeidiSQL click **New** and set **Network type** to *Microsoft SQL Server (TCP/IP)*.
2. **Hostname / IP**: `.\SQLEXPRESS` (or `localhost\SQLEXPRESS`, the same server as in `appsettings.json`).
3. Tick **Use Windows authentication** (matches `Trusted_Connection=True`), or enter a SQL login.
4. **Databases**: `LeaveManagementDB`, then **Open**.

If HeidiSQL can't find `.\SQLEXPRESS`, enable TCP/IP for SQLEXPRESS in *SQL Server Configuration Manager*
and make sure the *SQL Server Browser* service is running, or enter `localhost` with the port shown there.
Tables and stored procedures appear on the left; the `SchemaVersions` table shows which migrations have run.
