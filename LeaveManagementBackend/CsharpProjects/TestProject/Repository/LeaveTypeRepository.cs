using System.Data;
using Dapper;
using Microsoft.Data.SqlClient;
using TestProject.Models;

namespace TestProject.Repository
{
    public interface ILeaveRequestRepository
    {
        Task<LeaveRequestModel> CreateAsync(LeaveRequestModel request);
        Task<LeaveRequestModel> UpdateAsync(LeaveRequestModel request);
        Task<LeaveRequestModel> ApproveAsync(int requestId, int actorEmployeeId);
        Task<LeaveRequestModel> RejectAsync(int requestId, int actorEmployeeId, string cancelReason);
        Task<LeaveRequestModel> CancelAsync(int requestId, int actorEmployeeId, string cancelReason);
        Task<LeaveRequestModel?> GetByIdAsync(int requestId);
        Task<IEnumerable<LeaveRequestModel>> GetAllAsync(int actorEmployeeId);          // Admin → LIST_ALL
        Task<IEnumerable<LeaveRequestModel>> GetByDepartmentAsync(int actorEmployeeId); // Approver → LIST_BY_DEPT
        Task<IEnumerable<LeaveRequestModel>> GetByEmployeeAsync(int employeeId);        // Employee → LIST_BY_EMPLOYEE
        Task<IEnumerable<LeaveRequestModel>> GetListAsync();                            // General → LIST
    }

    public class LeaveRequestRepository : ILeaveRequestRepository
    {
        private readonly string _connectionString;
        public LeaveRequestRepository(string connectionString)
        { _connectionString = connectionString; }
        private SqlConnection GetConnection() => new SqlConnection(_connectionString);

        // ── CREATE ────────────────────────────────────────────────────────
        public async Task<LeaveRequestModel> CreateAsync(LeaveRequestModel req)
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation",               "CREATE");
            p.Add("@employee_Id",             req.employee_Id);
            p.Add("@leaveCategory_Id",        req.leaveCategory_Id);
            p.Add("@leaveRequest_Reason",     req.leaveRequest_Reason);
            p.Add("@leaveRequest_DateFrom",   req.leaveRequest_DateFrom);
            p.Add("@leaveRequest_DateTo",     req.leaveRequest_DateTo);
            p.Add("@leaveRequest_TotalDays",  req.leaveRequest_TotalDays);
            p.Add("@leaveRequest_TotalHours", req.leaveRequest_TotalHours);
            p.Add("@leaveRequest_TimeIn",     req.leaveRequest_TimeIn);
            p.Add("@leaveRequest_TimeOut",    req.leaveRequest_TimeOut);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<LeaveRequestModel>(
                "sp_CRUD_leaveType", p, commandType: CommandType.StoredProcedure);
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
            return result!;
        }

        // ── UPDATE ────────────────────────────────────────────────────────
        public async Task<LeaveRequestModel> UpdateAsync(LeaveRequestModel req)
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation",               "UPDATE");
            p.Add("@leaveRequest_Id",         req.leaveRequest_Id);
            p.Add("@leaveCategory_Id",        req.leaveCategory_Id);
            p.Add("@leaveRequest_Reason",     req.leaveRequest_Reason);
            p.Add("@leaveRequest_DateFrom",   req.leaveRequest_DateFrom);
            p.Add("@leaveRequest_DateTo",     req.leaveRequest_DateTo);
            p.Add("@leaveRequest_TotalDays",  req.leaveRequest_TotalDays);
            p.Add("@leaveRequest_TotalHours", req.leaveRequest_TotalHours);
            p.Add("@leaveRequest_TimeIn",     req.leaveRequest_TimeIn);
            p.Add("@leaveRequest_TimeOut",    req.leaveRequest_TimeOut);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<LeaveRequestModel>(
                "sp_CRUD_leaveType", p, commandType: CommandType.StoredProcedure);
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
            return result!;
        }

        // ── APPROVE ───────────────────────────────────────────────────────
        public async Task<LeaveRequestModel> ApproveAsync(int requestId, int actorEmployeeId)
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation",        "APPROVE");
            p.Add("@leaveRequest_Id",  requestId);
            p.Add("@actorEmployee_Id", actorEmployeeId);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<LeaveRequestModel>(
                "sp_CRUD_leaveType", p, commandType: CommandType.StoredProcedure);
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
            return result!;
        }

        // ── REJECT ────────────────────────────────────────────────────────
        public async Task<LeaveRequestModel> RejectAsync(
            int requestId, int actorEmployeeId, string cancelReason)
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation",                 "REJECT");
            p.Add("@leaveRequest_Id",           requestId);
            p.Add("@actorEmployee_Id",          actorEmployeeId);
            p.Add("@leaveRequest_CancelReason", cancelReason);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<LeaveRequestModel>(
                "sp_CRUD_leaveType", p, commandType: CommandType.StoredProcedure);
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
            return result!;
        }

        // ── CANCEL ────────────────────────────────────────────────────────
        public async Task<LeaveRequestModel> CancelAsync(
            int requestId, int actorEmployeeId, string cancelReason)
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation",                 "CANCEL");
            p.Add("@leaveRequest_Id",           requestId);
            p.Add("@actorEmployee_Id",          actorEmployeeId);
            p.Add("@leaveRequest_CancelReason", cancelReason);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            var result = await conn.QueryFirstOrDefaultAsync<LeaveRequestModel>(
                "sp_CRUD_leaveType", p, commandType: CommandType.StoredProcedure);
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
            return result!;
        }

        // ── READ (single by ID) ───────────────────────────────────────────
        public async Task<LeaveRequestModel?> GetByIdAsync(int requestId)
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation",       "READ");
            p.Add("@leaveRequest_Id", requestId);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            return await conn.QueryFirstOrDefaultAsync<LeaveRequestModel>(
                "sp_CRUD_leaveType", p, commandType: CommandType.StoredProcedure);
        }

        // ── LIST (general — no role filter) ──────────────────────────────
        public async Task<IEnumerable<LeaveRequestModel>> GetListAsync()
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation", "LIST");
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            var result = await conn.QueryAsync<LeaveRequestModel>(
                "sp_CRUD_leaveType", p, commandType: CommandType.StoredProcedure);
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
            return result;
        }

        // ── LIST_ALL — Admin (all departments) ────────────────────────────
        public async Task<IEnumerable<LeaveRequestModel>> GetAllAsync(int actorEmployeeId)
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation",        "LIST_ALL");
            p.Add("@actorEmployee_Id", actorEmployeeId);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            var result = await conn.QueryAsync<LeaveRequestModel>(
                "sp_CRUD_leaveType", p, commandType: CommandType.StoredProcedure);
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
            return result;
        }

        // ── LIST_BY_DEPT — Approver (their assigned departments only) ─────
        public async Task<IEnumerable<LeaveRequestModel>> GetByDepartmentAsync(int actorEmployeeId)
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation",        "LIST_BY_DEPT");
            p.Add("@actorEmployee_Id", actorEmployeeId);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            var result = await conn.QueryAsync<LeaveRequestModel>(
                "sp_CRUD_leaveType", p, commandType: CommandType.StoredProcedure);
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
            return result;
        }

        // ── LIST_BY_EMPLOYEE — Employee (their own requests only) ─────────
        public async Task<IEnumerable<LeaveRequestModel>> GetByEmployeeAsync(int employeeId)
        {
            using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@Operation",   "LIST_BY_EMPLOYEE");
            p.Add("@employee_Id", employeeId);
            p.Add("@ErrorMessage", dbType: DbType.String, size: 500,
                   direction: ParameterDirection.Output);
            var result = await conn.QueryAsync<LeaveRequestModel>(
                "sp_CRUD_leaveType", p, commandType: CommandType.StoredProcedure);
            var err = p.Get<string>("@ErrorMessage");
            if (!string.IsNullOrEmpty(err)) throw new Exception(err);
            return result;
        }
    }
}