using System.Data;
using Dapper;
using Microsoft.Data.SqlClient;
using TestProject.Models;

namespace TestProject.Repository
{
    public interface ILeaveCategoryRepository
    {
        Task<LeaveCategoryModel>  CreateLeaveCategoryAsync(LeaveCategoryModel category);
        Task<LeaveCategoryModel>  UpdateLeaveCategoryAsync(LeaveCategoryModel category);
        Task<LeaveCategoryModel?> GetLeaveCategoryByIdAsync(int id);
        Task<IEnumerable<LeaveCategoryModel>> GetAllLeaveCategoriesAsync();
        Task<LeaveCategoryModel>  DeactivateLeaveCategoryAsync(int id);

        // NEW: returns all active categories with auto-computed VL/SL credits
        // based on the employee's joining date (probation & anniversary logic)
        Task<IEnumerable<LeaveCategoryAutoAssignModel>> GetAutoAssignCreditsAsync(DateTime joiningDate);
    }

    public class LeaveCategoryRepository : ILeaveCategoryRepository
    {
        private readonly string _connectionString;
        public LeaveCategoryRepository(string connectionString) { _connectionString = connectionString; }
        private SqlConnection GetConnection() => new SqlConnection(_connectionString);

        // ── CREATE ──────────────────────────────────────────────────────────
        public async Task<LeaveCategoryModel> CreateLeaveCategoryAsync(LeaveCategoryModel category)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation",                  "CREATE");
            parameters.Add("@leaveCategory_Name",         category.leaveCategory_Name);
            parameters.Add("@leaveCategory_Code",         category.leaveCategory_Code);
            parameters.Add("@leaveCategory_Credits",      category.leaveCategory_Credits);
            parameters.Add("@leaveCategory_CreditType",   category.leaveCategory_CreditType);
            parameters.Add("@leaveCategory_RequiresTime", category.leaveCategory_RequiresTime);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);

            var result = await conn.QueryFirstOrDefaultAsync<LeaveCategoryModel>(
                "sp_CRUD_LeaveCategories", parameters, commandType: CommandType.StoredProcedure);

            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result ?? category;
        }

        // ── UPDATE ──────────────────────────────────────────────────────────
        public async Task<LeaveCategoryModel> UpdateLeaveCategoryAsync(LeaveCategoryModel category)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation",                  "UPDATE");
            parameters.Add("@leaveCategory_Id",           category.leaveCategory_Id);
            parameters.Add("@leaveCategory_Name",         category.leaveCategory_Name);
            parameters.Add("@leaveCategory_Code",         category.leaveCategory_Code);
            parameters.Add("@leaveCategory_Credits",      category.leaveCategory_Credits);
            parameters.Add("@leaveCategory_CreditType",   category.leaveCategory_CreditType);
            parameters.Add("@leaveCategory_RequiresTime", category.leaveCategory_RequiresTime);
            parameters.Add("@leaveCategory_Status",       category.leaveCategory_Status);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);

            var result = await conn.QueryFirstOrDefaultAsync<LeaveCategoryModel>(
                "sp_CRUD_LeaveCategories", parameters, commandType: CommandType.StoredProcedure);

            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result!;
        }

        // ── READ ─────────────────────────────────────────────────────────────
        public async Task<LeaveCategoryModel?> GetLeaveCategoryByIdAsync(int id)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation",       "READ");
            parameters.Add("@leaveCategory_Id", id);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryFirstOrDefaultAsync<LeaveCategoryModel>(
                "sp_CRUD_LeaveCategories", parameters, commandType: CommandType.StoredProcedure);
        }

        // ── LIST ALL ─────────────────────────────────────────────────────────
        public async Task<IEnumerable<LeaveCategoryModel>> GetAllLeaveCategoriesAsync()
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation",    "LIST");
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<LeaveCategoryModel>(
                "sp_CRUD_LeaveCategories", parameters, commandType: CommandType.StoredProcedure);
        }

        // ── DEACTIVATE ───────────────────────────────────────────────────────
        public async Task<LeaveCategoryModel> DeactivateLeaveCategoryAsync(int id)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation",       "DEACTIVATE");
            parameters.Add("@leaveCategory_Id", id);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);

            var result = await conn.QueryFirstOrDefaultAsync<LeaveCategoryModel>(
                "sp_CRUD_LeaveCategories", parameters, commandType: CommandType.StoredProcedure);

            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result!;
        }

        // ── AUTO_ASSIGN_BY_EMPLOYEE (NEW) ─────────────────────────────────────
        // Calls sp with AUTO_ASSIGN_BY_EMPLOYEE operation.
        // SP computes VL/SL credits based on months/years from joining date:
        //   0–6 months  (probation) : VL=0,  SL=0
        //   6+ months   (year 1)    : VL=5,  SL=5
        //   Year 1 anniversary      : VL=6,  SL=5
        //   Year 2                  : VL=7   ...up to VL=10 (year 5+)
        public async Task<IEnumerable<LeaveCategoryAutoAssignModel>> GetAutoAssignCreditsAsync(DateTime joiningDate)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation",              "AUTO_ASSIGN_BY_EMPLOYEE");
            parameters.Add("@employee_JoiningDate",   joiningDate.Date);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);

            var result = await conn.QueryAsync<LeaveCategoryAutoAssignModel>(
                "sp_CRUD_LeaveCategories", parameters, commandType: CommandType.StoredProcedure);

            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result;
        }
    }
}