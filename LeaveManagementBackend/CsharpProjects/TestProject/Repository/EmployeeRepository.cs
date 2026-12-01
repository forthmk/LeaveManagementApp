using System.Data;
using Dapper;
using Microsoft.Data.SqlClient;
using TestProject.Models;

namespace TestProject.Repository
{
    public interface IEmployeeRepository
    {
        Task<EmployeeModel> CreateEmployeeAsync(EmployeeModel employee);
        Task<EmployeeModel> UpdateEmployeeAsync(EmployeeModel employee);
        Task<EmployeeModel?> GetEmployeeByIdAsync(int id);
        Task<IEnumerable<EmployeeModel>> GetAllEmployeesAsync();
        Task<EmployeeModel> DeactivateEmployeeAsync(int id);
        Task<EmployeeModel?> LoginAsync(string userName, string password);
        Task<string> GetNextEmployeeCodeAsync();
        Task<bool> IsUsernameTakenAsync(string userName, int excludeId);
    }

    public class EmployeeRepository : IEmployeeRepository
    {
        private readonly string _connectionString;
        public EmployeeRepository(string connectionString) { _connectionString = connectionString; }
        private SqlConnection GetConnection() => new SqlConnection(_connectionString);

        public async Task<EmployeeModel> CreateEmployeeAsync(EmployeeModel employee)
        {
            using var conn = GetConnection();
            var codes = await conn.QueryAsync<string>("sp_GetNextEmployeeCode", commandType: CommandType.StoredProcedure);
            int maxNumber = codes.Select(code => { var part = code.Replace("EMP-", ""); return int.TryParse(part, out int n) ? n : 0; }).DefaultIfEmpty(0).Max();
            employee.employee_Code = $"EMP-{(maxNumber + 1):D3}";

            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "CREATE");
            parameters.Add("@employee_FullName", employee.employee_FullName);
            parameters.Add("@employee_Code", employee.employee_Code);
            parameters.Add("@employee_Department", employee.employee_Department);
            parameters.Add("@employee_DateOfBirth", employee.employee_DateOfBirth);
            parameters.Add("@employee_JoiningDate", employee.employee_JoiningDate);
            parameters.Add("@isAdmin", employee.isAdmin);
            parameters.Add("@isApprover", employee.isApprover);
            parameters.Add("@employee_UserName", employee.employee_UserName);
            parameters.Add("@employee_Password", PasswordHasher.Hash(employee.employee_Password));
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);

            var result = await conn.QueryFirstOrDefaultAsync<EmployeeModel>("sp_CRUD_Employees", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result ?? employee;
        }

        public async Task<EmployeeModel> UpdateEmployeeAsync(EmployeeModel employee)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "UPDATE");
            parameters.Add("@employee_Id", employee.employee_Id);
            parameters.Add("@employee_FullName", employee.employee_FullName);
            parameters.Add("@employee_Code", employee.employee_Code);
            parameters.Add("@employee_Department", employee.employee_Department);
            parameters.Add("@employee_DateOfBirth", employee.employee_DateOfBirth);
            parameters.Add("@employee_JoiningDate", employee.employee_JoiningDate);
            parameters.Add("@isAdmin", employee.isAdmin);
            parameters.Add("@isApprover", employee.isApprover);
            parameters.Add("@employee_UserName", employee.employee_UserName);
            parameters.Add("@employee_Status", employee.employee_Status);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            if (!string.IsNullOrWhiteSpace(employee.employee_Password))
                parameters.Add("@employee_Password", PasswordHasher.Hash(employee.employee_Password));
            else
                parameters.Add("@employee_Password", null);
            var result = await conn.QueryFirstOrDefaultAsync<EmployeeModel>("sp_CRUD_Employees", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result!;
        }

        public async Task<EmployeeModel?> GetEmployeeByIdAsync(int id)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "READ");
            parameters.Add("@employee_Id", id);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryFirstOrDefaultAsync<EmployeeModel>("sp_CRUD_Employees", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<EmployeeModel>> GetAllEmployeesAsync()
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST");
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<EmployeeModel>("sp_CRUD_Employees", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<EmployeeModel> DeactivateEmployeeAsync(int id)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "DEACTIVATE");
            parameters.Add("@employee_Id", id);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<EmployeeModel>("sp_CRUD_Employees", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result!;
        }
        public async Task<EmployeeModel?> LoginAsync(string userName, string password)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST");
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                           direction: ParameterDirection.Output);

            var employees = await conn.QueryAsync<EmployeeModel>(
                "sp_CRUD_Employees", parameters,
                commandType: CommandType.StoredProcedure);

            var employee = employees.FirstOrDefault(e =>
                e.employee_UserName.Equals(userName, StringComparison.OrdinalIgnoreCase));

            // ── DEBUG ─────────────────────────────────────────────────────────
            Console.WriteLine($"Employee found: {employee?.employee_UserName}");
            Console.WriteLine($"DB Password hash: {employee?.employee_Password}");
            Console.WriteLine($"DB Password is null: {employee?.employee_Password == null}");
            Console.WriteLine($"DB Password is empty: {employee?.employee_Password == ""}");
            // ─────────────────────────────────────────────────────────────────

            if (employee == null) return null;

            bool isValid = PasswordHasher.Verify(password, employee.employee_Password);
            Console.WriteLine($"Password valid: {isValid}");

            if (!isValid) return null;
            return employee;
        }

        public async Task<string> GetNextEmployeeCodeAsync()
        {
            using var conn = GetConnection();
            var codes = await conn.QueryAsync<string>("sp_GetNextEmployeeCode", commandType: CommandType.StoredProcedure);
            int maxNumber = codes.Select(code => { var part = code.Replace("EMP-", ""); return int.TryParse(part, out int n) ? n : 0; }).DefaultIfEmpty(0).Max();
            return $"EMP-{(maxNumber + 1):D3}";
        }

        public async Task<bool> IsUsernameTakenAsync(string userName, int excludeId)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST");
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var employees = await conn.QueryAsync<EmployeeModel>("sp_CRUD_Employees", parameters, commandType: CommandType.StoredProcedure);
            return employees.Any(e => e.employee_UserName.Equals(userName, StringComparison.OrdinalIgnoreCase) && e.employee_Id != excludeId);
        }
    }
}
