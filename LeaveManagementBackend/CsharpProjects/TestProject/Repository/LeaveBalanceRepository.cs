using System.Data;
using Dapper;
using Microsoft.Data.SqlClient;
using TestProject.Models;

namespace TestProject.Repository
{
    public interface ILeaveBalanceRepository
    {
        Task<EmployeeLeaveBalanceModel> CreateLeaveBalanceAsync(EmployeeLeaveBalanceModel leaveBalance);
        Task<EmployeeLeaveBalanceModel> UpdateLeaveBalanceAsync(EmployeeLeaveBalanceModel leaveBalance);
        Task<EmployeeLeaveBalanceModel?> GetLeaveBalanceByIdAsync(int id);
        Task<IEnumerable<EmployeeLeaveBalanceModel>> GetAllLeaveBalancesAsync();
        Task<IEnumerable<EmployeeLeaveBalanceModel>> GetLeaveBalancesByEmployeeAsync(int employeeId);
        Task<EmployeeLeaveBalanceModel?> GetBalanceByEmployeeAndCategoryAsync(int employeeId, int categoryId, int year); // ✅ added
        Task<EmployeeLeaveBalanceModel> DeductLeaveBalanceAsync(int employeeId, int categoryId, int year, decimal days); // ✅ added
    }

    public class LeaveBalanceRepository : ILeaveBalanceRepository
    {
        private readonly string _connectionString;
        public LeaveBalanceRepository(string connectionString) { _connectionString = connectionString; }
        private SqlConnection GetConnection() => new SqlConnection(_connectionString);

        // ── CREATE ──────────────────────────────────────────────────────
        public async Task<EmployeeLeaveBalanceModel> CreateLeaveBalanceAsync(EmployeeLeaveBalanceModel leaveBalance)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation",                  "CREATE");
            parameters.Add("@employee_Id",                leaveBalance.employee_Id);
            parameters.Add("@leaveCategory_Id",           leaveBalance.leaveCategory_Id);
            parameters.Add("@leaveBalance_Year",          leaveBalance.leaveBalance_Year);
            parameters.Add("@leaveBalance_TotalCredits",  leaveBalance.leaveBalance_TotalCredits);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<EmployeeLeaveBalanceModel>("sp_CRUD_LeaveBalances", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result ?? leaveBalance;
        }

        // ── UPDATE ──────────────────────────────────────────────────────
        public async Task<EmployeeLeaveBalanceModel> UpdateLeaveBalanceAsync(EmployeeLeaveBalanceModel leaveBalance)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation",                 "UPDATE");
            parameters.Add("@leaveBalance_Id",           leaveBalance.leaveBalance_Id);
            parameters.Add("@leaveBalance_TotalCredits", leaveBalance.leaveBalance_TotalCredits);
            parameters.Add("@leaveBalance_UsedDays",     leaveBalance.leaveBalance_UsedDays);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<EmployeeLeaveBalanceModel>("sp_CRUD_LeaveBalances", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result!;
        }

        // ── READ ────────────────────────────────────────────────────────
        public async Task<EmployeeLeaveBalanceModel?> GetLeaveBalanceByIdAsync(int id)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation",       "READ");
            parameters.Add("@leaveBalance_Id", id);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryFirstOrDefaultAsync<EmployeeLeaveBalanceModel>("sp_CRUD_LeaveBalances", parameters, commandType: CommandType.StoredProcedure);
        }

        // ── LIST ALL ────────────────────────────────────────────────────
        public async Task<IEnumerable<EmployeeLeaveBalanceModel>> GetAllLeaveBalancesAsync()
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST");
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<EmployeeLeaveBalanceModel>("sp_CRUD_LeaveBalances", parameters, commandType: CommandType.StoredProcedure);
        }

        // ── LIST BY EMPLOYEE ────────────────────────────────────────────
        public async Task<IEnumerable<EmployeeLeaveBalanceModel>> GetLeaveBalancesByEmployeeAsync(int employeeId)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation",   "LIST_BY_EMPLOYEE");
            parameters.Add("@employee_Id", employeeId);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryAsync<EmployeeLeaveBalanceModel>("sp_CRUD_LeaveBalances", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result;
        }

        // ── GET BY EMPLOYEE + CATEGORY ─────────────────────────
        public async Task<EmployeeLeaveBalanceModel?> GetBalanceByEmployeeAndCategoryAsync(
            int employeeId, int categoryId, int year)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation",          "GET_BY_EMPLOYEE_CATEGORY");
            parameters.Add("@employee_Id",         employeeId);
            parameters.Add("@leaveCategory_Id",    categoryId);
            parameters.Add("@leaveBalance_Year",   year);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryFirstOrDefaultAsync<EmployeeLeaveBalanceModel>(
                "sp_CRUD_LeaveBalances", parameters, commandType: CommandType.StoredProcedure);
        }

        // ── DEDUCT BALANCE──────────────────────────────────────
        public async Task<EmployeeLeaveBalanceModel> DeductLeaveBalanceAsync(
            int employeeId, int categoryId, int year, decimal days)
        {
            // Get current balance first
            var balance = await GetBalanceByEmployeeAndCategoryAsync(employeeId, categoryId, year);

            // If no balance record exists yet (e.g. new employee, balance not yet assigned)
            // allow the request to proceed without deducting
            if (balance == null)
                return new EmployeeLeaveBalanceModel
                {
                    employee_Id       = employeeId,
                    leaveCategory_Id  = categoryId,
                    leaveBalance_Year = year
                };

            var remaining = balance.leaveBalance_TotalCredits - balance.leaveBalance_UsedDays;
            if (days > remaining)
                throw new Exception($"Insufficient leave balance. You only have {remaining} day(s) remaining.");

            // Update used days
            balance.leaveBalance_UsedDays += days;
            return await UpdateLeaveBalanceAsync(balance);
        }
    }
}