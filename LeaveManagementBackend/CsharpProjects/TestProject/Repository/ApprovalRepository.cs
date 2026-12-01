using System.Data;
using Dapper;
using Microsoft.Data.SqlClient;
using TestProject.Models;

namespace TestProject.Repository
{
    public interface IApprovalRepository
    {
        Task<ApprovalModel> CreateApprovalAsync(ApprovalModel approval);
        Task<ApprovalModel?> GetApprovalByIdAsync(int id);
        Task<IEnumerable<ApprovalModel>> GetAllApprovalsAsync();
        Task<IEnumerable<ApprovalModel>> GetApprovalsByApproverAsync(int approverEmployeeId);
        Task<IEnumerable<ApprovalModel>> GetPendingApprovalsByApproverAsync(int approverEmployeeId);
        Task<ApprovalModel> ApproveLeaveAsync(int leaveRequestId, int approverEmployeeId);
        Task<ApprovalModel> RejectLeaveAsync(int leaveRequestId, int approverEmployeeId, string rejectReason);
        Task<ApprovalSummaryModel> GetSummaryAsync();
    }

    public class ApprovalRepository : IApprovalRepository
    {
        private readonly string _connectionString;
        public ApprovalRepository(string connectionString) { _connectionString = connectionString; }
        private SqlConnection GetConnection() => new SqlConnection(_connectionString);

        public async Task<ApprovalModel> CreateApprovalAsync(ApprovalModel approval)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "CREATE");
            parameters.Add("@leaveRequest_Id", approval.leaveRequest_Id);
            parameters.Add("@approver_EmployeeId", approval.approver_EmployeeId);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<ApprovalModel>("sp_CRUD_Approval", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result ?? approval;
        }

        public async Task<ApprovalModel?> GetApprovalByIdAsync(int id)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "READ");
            parameters.Add("@approval_Id", id);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryFirstOrDefaultAsync<ApprovalModel>("sp_CRUD_Approval", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<ApprovalModel>> GetAllApprovalsAsync()
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST");
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<ApprovalModel>("sp_CRUD_Approval", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<ApprovalModel>> GetApprovalsByApproverAsync(int approverEmployeeId)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST_BY_APPROVER");
            parameters.Add("@approver_EmployeeId", approverEmployeeId);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<ApprovalModel>("sp_CRUD_Approval", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<ApprovalModel>> GetPendingApprovalsByApproverAsync(int approverEmployeeId)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "LIST_PENDING_BY_APPROVER");
            parameters.Add("@approver_EmployeeId", approverEmployeeId);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            return await conn.QueryAsync<ApprovalModel>("sp_CRUD_Approval", parameters, commandType: CommandType.StoredProcedure);
        }

        public async Task<ApprovalModel> ApproveLeaveAsync(int leaveRequestId, int approverEmployeeId)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "APPROVE");
            parameters.Add("@leaveRequest_Id", leaveRequestId);
            parameters.Add("@approver_EmployeeId", approverEmployeeId);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<ApprovalModel>("sp_CRUD_Approval", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result!;
        }

        public async Task<ApprovalModel> RejectLeaveAsync(int leaveRequestId, int approverEmployeeId, string rejectReason)
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "REJECT");
            parameters.Add("@leaveRequest_Id", leaveRequestId);
            parameters.Add("@approver_EmployeeId", approverEmployeeId);
            parameters.Add("@approval_RejectReason", rejectReason);
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<ApprovalModel>("sp_CRUD_Approval", parameters, commandType: CommandType.StoredProcedure);
            var errorMessage = parameters.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(errorMessage)) throw new Exception(errorMessage);
            return result!;
        }

        public async Task<ApprovalSummaryModel> GetSummaryAsync()
        {
            using var conn = GetConnection();
            var parameters = new DynamicParameters();
            parameters.Add("@Operation", "SUMMARY");
            parameters.Add("@ErrorMessage", dbType: DbType.String, size: 500, direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<ApprovalSummaryModel>("sp_CRUD_Approval", parameters, commandType: CommandType.StoredProcedure);
            return result!;
        }
    }
}
