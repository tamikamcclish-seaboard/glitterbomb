# schedule_task.ps1
# ==================
# Register a Windows Task Scheduler task to run weekly HTC vs Actual reports.
# Usage:
#   powershell -ExecutionPolicy Bypass -File schedule_task.ps1
#
# Schedules the task to run every Monday at 6:00 AM.
# Adjust $DayOfWeek and $StartTime as needed.

#Requires -RunAsAdministrator

$TaskName = "SeaboardPMO-WeeklyHTCReport"
$Description = "Download and analyze weekly HTC vs Actual hours from SharePoint"
$WorkingDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
$ScriptPath = Join-Path $WorkingDirectory "run_weekly_report.py"
$ConfigPath = Join-Path $WorkingDirectory "config.json"

# Python executable (assumes python is in PATH)
$PythonExe = "python"

# Build the command line
$Arguments = @(
    "`"$ScriptPath`"",
    "--config `"$ConfigPath`""
) -join " "

Write-Host "=" * 70
Write-Host "WINDOWS TASK SCHEDULER SETUP"
Write-Host "=" * 70
Write-Host ""
Write-Host "Task Name:       $TaskName"
Write-Host "Working Dir:     $WorkingDirectory"
Write-Host "Script:          $ScriptPath"
Write-Host "Config:          $ConfigPath"
Write-Host "Schedule:        Every Monday at 6:00 AM"
Write-Host ""

# Check if task already exists
$ExistingTask = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
if ($ExistingTask) {
    Write-Host "WARNING: Task '$TaskName' already exists. Updating..."
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
}

# Create trigger (every Monday at 6:00 AM)
$Trigger = New-ScheduledTaskTrigger `
    -Weekly `
    -DaysOfWeek Monday `
    -At "06:00"

# Create action (run Python script)
$Action = New-ScheduledTaskAction `
    -Execute $PythonExe `
    -Argument $Arguments `
    -WorkingDirectory $WorkingDirectory

# Create settings (allow on-demand trigger, run with highest privileges)
$Settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -RunOnlyIfNetworkAvailable `
    -StartWhenAvailable `
    -RestartCount 3 `
    -RestartInterval (New-TimeSpan -Minutes 5)

# Create principal (run as SYSTEM or current user)
$Principal = New-ScheduledTaskPrincipal `
    -UserId "SYSTEM" `
    -RunLevel Highest `
    -ProcessTokenSidType Default

# Register the task
try {
    Register-ScheduledTask `
        -TaskName $TaskName `
        -Description $Description `
        -Trigger $Trigger `
        -Action $Action `
        -Settings $Settings `
        -Principal $Principal `
        -Force
    Write-Host ""
    Write-Host "✓ Task registered successfully!"
    Write-Host ""
    Write-Host "Next steps:"
    Write-Host "  1. Open Task Scheduler (taskmgr.exe or 'Task Scheduler' in Start menu)"
    Write-Host "  2. Find task: Library\$TaskName"
    Write-Host "  3. Right-click → Properties → Triggers → Edit to adjust schedule if needed"
    Write-Host ""
    Write-Host "To run immediately:"
    Write-Host "  powershell -Command 'Start-ScheduledTask -TaskName \"$TaskName\"'"
    Write-Host ""
}
catch {
    Write-Host "ERROR: Failed to register task" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Exit 1
}
