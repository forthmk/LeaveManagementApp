# Leave Management App

Full-stack leave management system.

- `LeaveManagementBackend/` – ASP.NET Core Web API (.NET 10, Dapper, SQL Server)
- `LeaveManagementFrontend/leave-management-frontend/` – Angular frontend
- `database/script.sql` – SQL Server schema and stored procedures (creates `LeaveManagementDB`)
- `sample-data/` – sample holiday upload file and report export

## Running locally

1. Run `database/script.sql` in SQL Server (SSMS) to create the database.
2. Set the connection string in `LeaveManagementBackend/CsharpProjects/TestProject/appsettings.json`
   (defaults to `Server=.\SQLEXPRESS;Database=LeaveManagementDB;Trusted_Connection=True`).
3. Backend: `cd LeaveManagementBackend/CsharpProjects/TestProject && dotnet run`
4. Frontend: `cd LeaveManagementFrontend/leave-management-frontend && npm install && npm start`

For deployment, provide the production connection string through an environment variable
(`ConnectionStrings__DefaultConnection`) instead of committing it.
