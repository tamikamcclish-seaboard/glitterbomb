<#
.SYNOPSIS
    Starts the StarLog 3-process local development stack.

.DESCRIPTION
    Launches the .NET API (port 5296), Vite dev server (port 5173),
    and SWA CLI proxy (port 4280). Press Ctrl+C to stop all processes.

.NOTES
    Prerequisites: .NET 8 SDK, Node.js 20+, SWA CLI (npm i -g @azure/static-web-apps-cli)
    Access the app at http://localhost:4280
#>

$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
Push-Location $scriptDir

$jobs = @()

try {
    Write-Host '=== StarLog Dev Stack ===' -ForegroundColor Cyan
    Write-Host ''

    # 1. Start .NET API (port 5296)
    Write-Host '[1/3] Starting .NET API on port 5296...' -ForegroundColor Yellow
    $apiJob = Start-Process -NoNewWindow -PassThru -FilePath 'dotnet' `
        -ArgumentList 'run', '--project', 'backend/StarLog.Api', '--launch-profile', 'http' `
        -RedirectStandardOutput 'backend-out.log' -RedirectStandardError 'backend-err.log'
    $jobs += $apiJob
    Write-Host "       PID: $($apiJob.Id)" -ForegroundColor DarkGray

    # 2. Start Vite dev server (port 5173)
    Write-Host '[2/3] Starting Vite dev server on port 5173...' -ForegroundColor Yellow
    $viteJob = Start-Process -NoNewWindow -PassThru -FilePath 'npm' `
        -ArgumentList 'run', 'dev' `
        -WorkingDirectory 'frontend' `
        -RedirectStandardOutput 'frontend-out.log' -RedirectStandardError 'frontend-err.log'
    $jobs += $viteJob
    Write-Host "       PID: $($viteJob.Id)" -ForegroundColor DarkGray

    # Wait for backend and frontend to initialize
    Write-Host ''
    Write-Host 'Waiting 5 seconds for backend and frontend to initialize...' -ForegroundColor DarkGray
    Start-Sleep -Seconds 5

    # 3. Start SWA CLI (port 4280) — foreground so Ctrl+C works
    Write-Host '[3/3] Starting SWA CLI proxy on port 4280...' -ForegroundColor Yellow
    Write-Host ''
    Write-Host '=== App available at http://localhost:4280 ===' -ForegroundColor Green
    Write-Host 'Press Ctrl+C to stop all processes.' -ForegroundColor DarkGray
    Write-Host ''

    swa start --config swa-cli.config.json
}
finally {
    Write-Host ''
    Write-Host 'Shutting down dev stack...' -ForegroundColor Yellow

    foreach ($job in $jobs) {
        if (-not $job.HasExited) {
            Write-Host "  Stopping PID $($job.Id)..." -ForegroundColor DarkGray
            Stop-Process -Id $job.Id -Force -ErrorAction SilentlyContinue
        }
    }

    # Clean up log files
    Remove-Item -Path 'backend-out.log', 'backend-err.log', 'frontend-out.log', 'frontend-err.log' -ErrorAction SilentlyContinue

    Pop-Location
    Write-Host 'Dev stack stopped.' -ForegroundColor Green
}
