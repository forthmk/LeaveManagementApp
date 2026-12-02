using Microsoft.AspNetCore.Http;
using TestProject.Repository;
using TestProject.Security;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
string connectionString = builder.Configuration.GetConnectionString("DefaultConnection")!;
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
if (app.Environment.IsDevelopment()) { app.UseSwagger(); app.UseSwaggerUI(); }
app.UseHttpsRedirection();
app.UseCors("AllowAngular");
app.UseSession();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
