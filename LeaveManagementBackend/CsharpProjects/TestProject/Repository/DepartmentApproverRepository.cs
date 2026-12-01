using System.Data;
using Dapper;
using Microsoft.Data.SqlClient;
using TestProject.Models;

namespace TestProject.Repository
{
    public interface IDepartmentApproverRepository
    {
        Task<DepartmentApproverModel> CreateDepartmentApproverAsync(DepartmentApproverModel deptApprover);
        Task<DepartmentApproverModel> UpdateDepartmentApproverAsync(DepartmentApproverModel deptApprover);
        Task<DepartmentApproverModel?> GetDepartmentApproverByIdAsync(int id);
        Task<IEnumerable<DepartmentApproverModel>> GetAllDepartmentApproversAsync();
        Task<IEnumerable<DepartmentApproverModel>> GetByDepartmentAsync(string departmentName);
        Task<DepartmentApproverModel> DeactivateDepartmentApproverAsync(int id);
    }

    public class DepartmentApproverRepository : IDepartmentApproverRepository
    {
        private readonly string _connectionString;
        public DepartmentApproverRepository(string connectionString) { _connectionString = connectionString; }
        private SqlConnection GetConnection() => new SqlConnection(_connectionString);

        public async Task<DepartmentApproverModel> CreateDepartmentApproverAsync(DepartmentApproverModel deptApprover)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "CREATE");
            parameters.Add("@department_Name", deptApprover.department_Name);
            parameters.Add("@approver_EmployeeId", deptApprover.approver_EmployeeId);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<DepartmentApproverModel>("sp_CRUD_DepartmentApprover", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result ?? deptApprover;
        }

        public async Task<DepartmentApproverModel> UpdateDepartmentApproverAsync(DepartmentApproverModel deptApprover)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "UPDATE");
            parameters.Add("@deptApprover_Id", deptApprover.deptApprover_Id);
            parameters.Add("@department_Name", deptApprover.department_Name);
            parameters.Add("@approver_EmployeeId", deptApprover.approver_EmployeeId);
            parameters.Add("@deptApprover_Status", deptApprover.deptApprover_Status);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<DepartmentApproverModel>("sp_CRUD_DepartmentApprover", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result!;
        }

        public async Task<DepartmentApproverModel?> GetDepartmentApproverByIdAsync(int id)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "READ");
            parameters.Add("@deptApprover_Id", id);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryFirstOrDefaultAsync<DepartmentApproverModel>("sp_CRUD_DepartmentApprover", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<DepartmentApproverModel>> GetAllDepartmentApproversAsync()
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST");
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<DepartmentApproverModel>("sp_CRUD_DepartmentApprover", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<DepartmentApproverModel>> GetByDepartmentAsync(string departmentName)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "GET_BY_DEPARTMENT");
            parameters.Add("@department_Name", departmentName);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<DepartmentApproverModel>("sp_CRUD_DepartmentApprover", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<DepartmentApproverModel> DeactivateDepartmentApproverAsync(int id)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "DEACTIVATE");
            parameters.Add("@deptApprover_Id", id);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<DepartmentApproverModel>("sp_CRUD_DepartmentApprover", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result!;
        }
    }
}
