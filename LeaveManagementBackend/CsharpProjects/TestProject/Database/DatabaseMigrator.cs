using System.Reflection;
using DbUp;
using DbUp.Engine;
using Microsoft.Data.SqlClient;

namespace TestProject.Database;

/// <summary>
/// Applies the numbered .sql files in Database/Migrations to the database.
/// Each file runs once, in name order, and is recorded in dbo.SchemaVersions.
/// </summary>
public static class DatabaseMigrator
{
    private const string BaselineScript = "0001_Baseline.sql";

    public static bool Migrate(string connectionString, ILogger logger, bool createDatabaseIfMissing = true)
    {
        try
        {
            return MigrateCore(connectionString, logger, createDatabaseIfMissing);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Could not run database migrations. Check the connection string and that SQL Server is running.");
            return false;
        }
    }

    private static bool MigrateCore(string connectionString, ILogger logger, bool createDatabaseIfMissing)
    {
        if (createDatabaseIfMissing)
        {
            EnsureDatabase.For.SqlDatabase(connectionString);
        }

        var upgrader = BuildUpgrader(connectionString);

        if (IsExistingDatabaseWithoutHistory(connectionString))
        {
            // The database was created earlier by running script.sql by hand.
            // Record the baseline as done instead of running it again.
            var baseline = upgrader.GetScriptsToExecute()
                .Select(s => s.Name)
                .FirstOrDefault(n => n.EndsWith(BaselineScript, StringComparison.OrdinalIgnoreCase));
            if (baseline != null)
            {
                logger.LogInformation("Existing database found. Marking {Script} as already applied.", ShortName(baseline));
                upgrader.MarkAsExecuted(baseline);
                upgrader = BuildUpgrader(connectionString);
            }
        }

        var pending = upgrader.GetScriptsToExecute();
        if (pending.Count == 0)
        {
            logger.LogInformation("Database is up to date. No migrations to run.");
            return true;
        }

        foreach (var script in pending)
        {
            logger.LogInformation("Pending migration: {Script}", ShortName(script.Name));
        }

        var result = upgrader.PerformUpgrade();
        if (!result.Successful)
        {
            logger.LogError(result.Error, "Migration {Script} failed. The database was left as it was before that file.",
                result.ErrorScript != null ? ShortName(result.ErrorScript.Name) : "(unknown)");
            return false;
        }

        logger.LogInformation("Applied {Count} migration(s).", result.Scripts.Count());
        return true;
    }

    public static void PrintStatus(string connectionString, ILogger logger)
    {
        var upgrader = BuildUpgrader(connectionString);
        var executed = upgrader.GetExecutedScripts();
        var pending = upgrader.GetScriptsToExecute();

        foreach (var name in executed)
            logger.LogInformation("  [applied] {Script}", ShortName(name));
        foreach (var script in pending)
            logger.LogInformation("  [pending] {Script}", ShortName(script.Name));
        if (IsExistingDatabaseWithoutHistory(connectionString))
            logger.LogInformation("  (existing database: the baseline will be marked as applied, not run)");
    }

    /// <summary>Creates the next numbered migration file in Database/Migrations.</summary>
    public static string CreateMigrationFile(string projectDirectory, string name)
    {
        var folder = Path.Combine(projectDirectory, "Database", "Migrations");
        Directory.CreateDirectory(folder);

        var next = Directory.GetFiles(folder, "*.sql")
            .Select(f => Path.GetFileName(f).Split('_')[0])
            .Select(n => int.TryParse(n, out var v) ? v : 0)
            .DefaultIfEmpty(0)
            .Max() + 1;

        var safeName = string.Concat(name.Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Select(w => char.ToUpperInvariant(w[0]) + w[1..]));
        safeName = new string(safeName.Where(c => char.IsLetterOrDigit(c) || c == '_').ToArray());
        if (string.IsNullOrEmpty(safeName)) safeName = "Change";

        var path = Path.Combine(folder, $"{next:D4}_{safeName}.sql");
        File.WriteAllText(path,
$@"/* {next:D4} - {safeName}
   Write the SQL for this change below. It runs once, automatically,
   the next time the backend starts (or with: dotnet run -- db:migrate).
   Use GO between statements that must run separately, for example
   before CREATE OR ALTER PROCEDURE. */

");
        return path;
    }

    private static UpgradeEngine BuildUpgrader(string connectionString) =>
        DeployChanges.To
            .SqlDatabase(connectionString)
            .WithScriptsEmbeddedInAssembly(Assembly.GetExecutingAssembly(),
                name => name.Contains(".Database.Migrations.", StringComparison.Ordinal)
                        && name.EndsWith(".sql", StringComparison.OrdinalIgnoreCase))
            .WithTransactionPerScript()
            .WithVariablesDisabled()
            .WithExecutionTimeout(TimeSpan.FromMinutes(5))
            .LogToNowhere()
            .Build();

    private static bool IsExistingDatabaseWithoutHistory(string connectionString)
    {
        using var connection = new SqlConnection(connectionString);
        connection.Open();
        using var command = connection.CreateCommand();
        command.CommandText = @"
SELECT CASE WHEN OBJECT_ID(N'dbo.SchemaVersions', N'U') IS NULL
             AND OBJECT_ID(N'dbo.employees_Table', N'U') IS NOT NULL
       THEN 1 ELSE 0 END";
        return (int)command.ExecuteScalar()! == 1;
    }

    private static string ShortName(string resourceName)
    {
        const string marker = ".Database.Migrations.";
        var i = resourceName.IndexOf(marker, StringComparison.Ordinal);
        return i >= 0 ? resourceName[(i + marker.Length)..] : resourceName;
    }
}
