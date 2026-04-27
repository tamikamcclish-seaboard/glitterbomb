<#
.SYNOPSIS
    Starts StarLog in simple 2-process dev mode (no SWA CLI needed).
.DESCRIPTION
    Launches .NET API (port 5296) and Vite dev server (port 5173).
    Auth is bypassed with a dev mock user (Admin role).
    Access the app at http://localhost:5173
#>

$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
Push-Location $scriptDir

$jobs = @()

try {
    Write-Host '=== StarLog Dev Stack (Simple) ===' -ForegroundColor Cyan
    Write-Host ''

    # 1. Start .NET API (port 5296)
    Write-Host '[1/2] Starting .NET API on port 5296...' -ForegroundColor Yellow
    $apiJob = Start-Process -NoNewWindow -PassThru -FilePath 'dotnet' `
        -ArgumentList 'run', '--project', 'backend/StarLog.Api', '--launch-profile', 'http' `
        -RedirectStandardOutput 'backend-out.log' -RedirectStandardError 'backend-err.log'
    $jobs += $apiJob
    Write-Host "       PID: $($apiJob.Id)" -ForegroundColor DarkGray

    Start-Sleep -Seconds 3

    # 2. Start Vite dev server (port 5173) — foreground
    Write-Host '[2/2] Starting Vite dev server on port 5173...' -ForegroundColor Yellow
    Write-Host ''
    Write-Host '=== App available at http://localhost:5173 ===' -ForegroundColor Green
    Write-Host '=== API Swagger at http://localhost:5296/swagger ===' -ForegroundColor Green
    Write-Host '=== Auth: auto-logged in as Dev User (Admin) ===' -ForegroundColor Green
    Write-Host ''

    Set-Location 'frontend'
    & npm run dev
}
finally {
    Write-Host ''
    Write-Host 'Shutting down...' -ForegroundColor Yellow
    foreach ($job in $jobs) {
        if (!$job.HasExited) { Stop-Process -Id $job.Id -Force -ErrorAction SilentlyContinue }
    }
    Pop-Location
    Write-Host 'Done.' -ForegroundColor Green
}
