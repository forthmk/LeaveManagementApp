using System.Data;
using Dapper;
using Microsoft.Data.SqlClient;
using TestProject.Models;

namespace TestProject.Repository
{
    public interface IReportsRepository
    {
        Task<ReportSummaryModel> GetSummaryAsync(int year);
        Task<IEnumerable<ReportByTypeModel>> GetByTypeAsync(int year);
        Task<IEnumerable<ReportByDepartmentModel>> GetByDepartmentAsync(int year);
        Task<IEnumerable<ReportDetailModel>> GetDetailAsync(int year, string? department);
    }

    public class ReportsRepository : IReportsRepository
    {
        private readonly string _connectionString;
        public ReportsRepository(string connectionString)
        { _connectionString = connectionString; }
        private SqlConnection GetConnection() => new SqlConnection(_connectionString);

        public async Task<ReportSummaryModel> GetSummaryAsync(int year)
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation", "SUMMARY");
            p.Add("@year", year);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<ReportSummaryModel>(
                "sp_CRUD_reports", p, commandType: CommandType.StoredProcedure);
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
            return result!;
        }

        public async Task<IEnumerable<ReportByTypeModel>> GetByTypeAsync(int year)
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation", "BY_TYPE");
            p.Add("@year", year);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            var result = await conn.QueryAsync<ReportByTypeModel>(
                "sp_CRUD_reports", p, commandType: CommandType.StoredProcedure);
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
            return result;
        }

        public async Task<IEnumerable<ReportByDepartmentModel>> GetByDepartmentAsync(int year)
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation", "BY_DEPARTMENT");
            p.Add("@year", year);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            var result = await conn.QueryAsync<ReportByDepartmentModel>(
                "sp_CRUD_reports", p, commandType: CommandType.StoredProcedure);
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
            return result;
        }

        public async Task<IEnumerable<ReportDetailModel>> GetDetailAsync(int year, string? department)
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation",   "DETAIL");
            p.Add("@year",        year);
            p.Add("@department",  department);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            var result = await conn.QueryAsync<ReportDetailModel>(
                "sp_CRUD_reports", p, commandType: CommandType.StoredProcedure);
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
            return result;
        }
    }
}