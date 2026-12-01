using System.Data;
using Dapper;
using Microsoft.Data.SqlClient;
using TestProject.Models;

namespace TestProject.Repository
{
    public interface ICalendarRepository
        {
        Task<IEnumerable<CalendarModel>> GetAllCalendarAsync();
        Task<IEnumerable<CalendarModel>> GetCalendarByEmployeeAsync(int employeeId);
        Task<IEnumerable<CalendarModel>> GetCalendarByDepartmentAsync(string departmentName);
        Task<IEnumerable<CalendarModel>> GetCalendarByDateRangeAsync(DateTime startDate, DateTime endDate);
        Task<CalendarModel?> GetCalendarByIdAsync(int calendarId);
        Task<CalendarModel> CreateCalendarAsync(int leaveRequestId); 
    }

    public class CalendarRepository : ICalendarRepository
    {
        private readonly string _connectionString;
        public CalendarRepository(string connectionString) { _connectionString = connectionString; }
        private SqlConnection GetConnection() => new SqlConnection(_connectionString);

        
        public async Task<CalendarModel> CreateCalendarAsync(int leaveRequestId)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "CREATE");
            parameters.Add("@leaveRequest_Id", leaveRequestId);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<CalendarModel>(
                "sp_CRUD_Calendar", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result!;
        }

        public async Task<IEnumerable<CalendarModel>> GetAllCalendarAsync()
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST");
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<CalendarModel>("sp_CRUD_Calendar", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<CalendarModel>> GetCalendarByEmployeeAsync(int employeeId)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST_BY_EMPLOYEE");
            parameters.Add("@employee_Id", employeeId);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<CalendarModel>("sp_CRUD_Calendar", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<CalendarModel>> GetCalendarByDepartmentAsync(string departmentName)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST_BY_DEPARTMENT");
            parameters.Add("@department_Name", departmentName);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<CalendarModel>("sp_CRUD_Calendar", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<CalendarModel>> GetCalendarByDateRangeAsync(DateTime startDate, DateTime endDate)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST_BY_DATE_RANGE");
            parameters.Add("@startDate", startDate);
            parameters.Add("@endDate", endDate);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<CalendarModel>("sp_CRUD_Calendar", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<CalendarModel?> GetCalendarByIdAsync(int calendarId)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "READ");
            parameters.Add("@calendar_Id", calendarId);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryFirstOrDefaultAsync<CalendarModel>("sp_CRUD_Calendar", parameters, commandType: CommandType.StoredProcedure);
        }
    }
}