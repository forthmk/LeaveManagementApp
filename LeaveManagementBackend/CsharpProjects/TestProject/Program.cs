using Microsoft.AspNetCore.Http;
using TestProject.Repository;
using TestProject.Security;
using TestProject.Database;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
string connectionString = builder.Configuration.GetConnectionString("DefaultConnection")!;

// Database commands: dotnet run -- db:migrate | db:status | db:new <Name>
if (args.Length > 0 && args[0].StartsWith("db:", StringComparison.OrdinalIgnoreCase))
{
    using var loggerFactory = LoggerFactory.Create(b => b.AddSimpleConsole(o => o.SingleLine = true));
    var dbLogger = loggerFactory.CreateLogger("Database");
    switch (args[0].ToLowerInvariant())
    {
        case "db:migrate":
            return DatabaseMigrator.Migrate(connectionString, dbLogger) ? 0 : 1;
        case "db:status":
            DatabaseMigrator.PrintStatus(connectionString, dbLogger);
            return 0;
        case "db:new":
            if (args.Length < 2) { dbLogger.LogError("Usage: dotnet run -- db:new <Name>"); return 1; }
            var file = DatabaseMigrator.CreateMigrationFile(builder.Environment.ContentRootPath, args[1]);
            dbLogger.LogInformation("Created {File}", file);
            return 0;
        default:
            dbLogger.LogError("Unknown command {Command}. Use db:migrate, db:status or db:new <Name>.", args[0]);
            return 1;
    }
}

builder.Services.AddDistributedMemoryCache();
builder.Services.AddSession(options =>
{
    options.IdleTimeout = TimeSpan.FromMinutes(30);
    options.Cookie.Name = ".TestProject.Session";
    options.Cookie.HttpOnly = true;
    options.Cookie.IsEssential = true;
    if (builder.Environment.IsDevelopment())
    {
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.Cookie.SecurePolicy = CookieSecurePolicy.None;
    }
    else
    {
        options.Cookie.SameSite = SameSiteMode.None;
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
    }
});
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular", policy =>
    {
        policy.WithOrigins("http://localhost:4200").AllowAnyHeader().AllowAnyMethod().AllowCredentials();
    });
});
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<IEmployeeRepository>(_ => new EmployeeRepository(connectionString));
builder.Services.AddScoped<ILeaveRequestRepository>(_ => new LeaveRequestRepository(connectionString));
builder.Services.AddScoped<ILeaveCategoryRepository>(_ => new LeaveCategoryRepository(connectionString));
builder.Services.AddScoped<IHolidayRepository>(_ => new HolidayRepository(connectionString));
builder.Services.AddScoped<ILeaveBalanceRepository>(_ => new LeaveBalanceRepository(connectionString));
builder.Services.AddScoped<IApprovalRepository>(_ => new ApprovalRepository(connectionString));
builder.Services.AddScoped<IDepartmentApproverRepository>(_ => new DepartmentApproverRepository(connectionString));
builder.Services.AddScoped<ICalendarRepository>(_ => new CalendarRepository(connectionString));
builder.Services.AddScoped<IPermissionRepository>(_ => new PermissionRepository(connectionString));
builder.Services.AddScoped<IPermissionService, PermissionService>();
builder.Services.AddScoped<IReportsRepository>(sp =>
    new ReportsRepository(builder.Configuration.GetConnectionString("DefaultConnection")!));


builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
var app = builder.Build();

// Apply any new database migrations before the API starts taking requests.
if (builder.Configuration.GetValue("Database:MigrateOnStartup", true)
    && !DatabaseMigrator.Migrate(connectionString, app.Logger))
{
    app.Logger.LogCritical("Database migration failed, so the backend did not start. See the error above.");
    return 1;
}

if (app.Environment.IsDevelopment()) { app.UseSwagger(); app.UseSwaggerUI(); }
app.UseHttpsRedirection();
app.UseCors("AllowAngular");
app.UseSession();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
return 0;
