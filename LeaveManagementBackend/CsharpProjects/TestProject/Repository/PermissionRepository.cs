using System.Data;
using System.Text.Json;
using Dapper;
using Microsoft.Data.SqlClient;
using TestProject.Models;

namespace TestProject.Repository
{
    public interface IPermissionRepository
    {
        Task<IEnumerable<ModuleModel>> GetModulesAsync();
        Task<IEnumerable<UserListItemModel>> GetUsersAsync();
        Task<(PermissionOwnerModel? owner, List<ModulePermissionModel> rows)> GetByEmployeeAsync(int employeeId);
        Task SaveAsync(int employeeId, int actorEmployeeId, IEnumerable<ModulePermissionModel> permissions);
        Task ResetAsync(int employeeId);
    }

    public class PermissionRepository : IPermissionRepository
    {
        private readonly string _connectionString;
        public PermissionRepository(string connectionString) { _connectionString = connectionString; }
        private SqlConnection GetConnection() => new SqlConnection(_connectionString);

        private static DynamicParameters Params(string operation)
        {
            var p = new DynamicParameters();
            p.Add("@Operation", operation);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return p;
        }

        private static void ThrowIfError(DynamicParameters p)
        {
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
        }

        public async Task<IEnumerable<ModuleModel>> GetModulesAsync()
        {
            using var conn = GetConnection();
            var p = Params("LIST_MODULES");
            var result = await conn.QueryAsync<ModuleModel>("sp_CRUD_UserPermissions", p, commandType: CommandType.StoredProcedure);
            ThrowIfError(p);
            return result;
        }

        public async Task<IEnumerable<UserListItemModel>> GetUsersAsync()
        {
            using var conn = GetConnection();
            var p = Params("LIST_USERS");
            var result = await conn.QueryAsync<UserListItemModel>("sp_CRUD_UserPermissions", p, commandType: CommandType.StoredProcedure);
            ThrowIfError(p);
            return result;
        }

        public async Task<(PermissionOwnerModel? owner, List<ModulePermissionModel> rows)> GetByEmployeeAsync(int employeeId)
        {
            using var conn = GetConnection();
            var p = Params("GET_BY_EMPLOYEE");
            p.Add("@employee_Id", employeeId);
            using var multi = await conn.QueryMultipleAsync("sp_CRUD_UserPermissions", p, commandType: CommandType.StoredProcedure);
            var owner = (await multi.ReadAsync<PermissionOwnerModel>()).FirstOrDefault();
            var rows = owner == null ? new List<ModulePermissionModel>() : (await multi.ReadAsync<ModulePermissionModel>()).ToList();
            return (owner, rows);
        }

        public async Task SaveAsync(int employeeId, int actorEmployeeId, IEnumerable<ModulePermissionModel> permissions)
        {
            using var conn = GetConnection();
            var p = Params("SAVE");
            p.Add("@employee_Id", employeeId);
            p.Add("@actorEmployee_Id", actorEmployeeId);
            p.Add("@PermissionsJson", JsonSerializer.Serialize(permissions));
            await conn.ExecuteAsync("sp_CRUD_UserPermissions", p, commandType: CommandType.StoredProcedure);
            ThrowIfError(p);
        }

        public async Task ResetAsync(int employeeId)
        {
            using var conn = GetConnection();
            var p = Params("RESET");
            p.Add("@employee_Id", employeeId);
            await conn.ExecuteAsync("sp_CRUD_UserPermissions", p, commandType: CommandType.StoredProcedure);
            ThrowIfError(p);
        }
    }
}
