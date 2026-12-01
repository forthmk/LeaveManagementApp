using System.Data;
using Dapper;
using Microsoft.Data.SqlClient;
using TestProject.Models;

namespace TestProject.Repository
{
    public interface IHolidayRepository
    {
        Task<HolidayModel> CreateHolidayAsync(HolidayModel holiday);
        Task<HolidayModel> UpdateHolidayAsync(HolidayModel holiday);
        Task<HolidayModel?> GetHolidayByIdAsync(int id);
        Task<IEnumerable<HolidayModel>> GetAllHolidaysAsync();
        Task<IEnumerable<HolidayModel>> GetHolidaysByDateRangeAsync(DateTime startDate, DateTime endDate);
        Task<bool> DeleteHolidayAsync(int id);
    }

    public class HolidayRepository : IHolidayRepository
    {
        private readonly string _connectionString;
        public HolidayRepository(string connectionString) { _connectionString = connectionString; }
        private SqlConnection GetConnection() => new SqlConnection(_connectionString);

        public async Task<HolidayModel> CreateHolidayAsync(HolidayModel holiday)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "CREATE");
            parameters.Add("@holiday_Name", holiday.holiday_Name);
            parameters.Add("@holiday_Date", holiday.holiday_Date);
            parameters.Add("@holiday_Description", holiday.holiday_Description);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<HolidayModel>("sp_CRUD_Holidays", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result ?? holiday;
        }

        public async Task<HolidayModel> UpdateHolidayAsync(HolidayModel holiday)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "UPDATE");
            parameters.Add("@holiday_Id", holiday.holiday_Id);
            parameters.Add("@holiday_Name", holiday.holiday_Name);
            parameters.Add("@holiday_Date", holiday.holiday_Date);
            parameters.Add("@holiday_Description", holiday.holiday_Description);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<HolidayModel>("sp_CRUD_Holidays", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result!;
        }

        public async Task<HolidayModel?> GetHolidayByIdAsync(int id)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "READ");
            parameters.Add("@holiday_Id", id);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryFirstOrDefaultAsync<HolidayModel>("sp_CRUD_Holidays", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<HolidayModel>> GetAllHolidaysAsync()
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST");
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<HolidayModel>("sp_CRUD_Holidays", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<HolidayModel>> GetHolidaysByDateRangeAsync(DateTime startDate, DateTime endDate)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST_BY_DATE_RANGE");
            parameters.Add("@startDate", startDate);
            parameters.Add("@endDate", endDate);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<HolidayModel>("sp_CRUD_Holidays", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<bool> DeleteHolidayAsync(int id)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "DELETE");
            parameters.Add("@holiday_Id", id);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            await conn.ExecuteAsync("sp_CRUD_Holidays", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return true;
        }
    }
}
