# Leave Management App

Full-stack leave management system.

- `LeaveManagementBackend/` – ASP.NET Core Web API (.NET 10, Dapper, SQL Server)
- `LeaveManagementFrontend/leave-management-frontend/` – Angular frontend
- `database/script.sql` – SQL Server schema and stored procedures (creates `LeaveManagementDB`)
- `database/permissions-update.sql` – adds the user permission tables to an existing database
- `sample-data/` – sample holiday upload file and report export
- `AureliaBackend/` – Aurelia Atelier store API (.NET 10, Entity Framework Core code-first, SQL Server), see its README
- `AureliaFrontend/` – Aurelia Atelier storefront (React + Vite + Tailwind), see its README

## Running locally

1. Run `database/script.sql` in SQL Server (SSMS) to create the database.
2. Set the connection string in `LeaveManagementBackend/CsharpProjects/TestProject/appsettings.json`
   (defaults to `Server=.\SQLEXPRESS;Database=LeaveManagementDB;Trusted_Connection=True`).
3. Backend: `cd LeaveManagementBackend/CsharpProjects/TestProject && dotnet run`
4. Frontend: `cd LeaveManagementFrontend/leave-management-frontend && npm install && npm start`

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

Existing database? Run `database/permissions-update.sql` once in SSMS (it is safe to run again).

## Aurelia Atelier store

A second system in this repository, built on the same backend layout. Quick start (Windows, SQL Server Express):

```powershell
cd AureliaBackend
dotnet tool restore
dotnet ef database update --project AureliaAtelier.Api     # creates AureliaAtelierDB + seed data
cd AureliaAtelier.Api; dotnet run --launch-profile http     # http://localhost:5080/swagger

cd ..\..\AureliaFrontend\aurelia-storefront
npm install; npm run dev                                    # http://localhost:5173
```
