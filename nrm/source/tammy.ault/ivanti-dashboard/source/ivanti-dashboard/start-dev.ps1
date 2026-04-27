# Ivanti Dashboard — Local Development Launcher
# Starts Functions host (port 7071) + Vite dev server (port 5173) + SWA CLI (port 4280)
# Access the app at: http://localhost:4280

$ErrorActionPreference = "Stop"
$projectRoot = $PSScriptRoot

Write-Host "Starting Ivanti Dashboard local dev environment..." -ForegroundColor Cyan

# Start Azure Functions host
$functionsPath = Join-Path $projectRoot "backend\IvantiDashboard.Functions"
$functionsJob = Start-Job -ScriptBlock {
    Set-Location $using:functionsPath
    func start --port 7071
}
Write-Host "  Functions host starting on port 7071..." -ForegroundColor Green

# Start Vite dev server
$frontendPath = Join-Path $projectRoot "frontend"
$viteJob = Start-Job -ScriptBlock {
    Set-Location $using:frontendPath
    npm run dev
}
Write-Host "  Vite dev server starting on port 5173..." -ForegroundColor Green

# Give the servers a moment to start
Start-Sleep -Seconds 5

# Start SWA CLI (proxy + auth emulation)
Write-Host "  SWA CLI starting on port 4280..." -ForegroundColor Green
Write-Host ""
Write-Host "  Dashboard available at: http://localhost:4280" -ForegroundColor Yellow
Write-Host "  Press Ctrl+C to stop all services" -ForegroundColor Gray
Write-Host ""

Set-Location $frontendPath
try {
    npx swa start http://localhost:5173 --api-devserver-url http://localhost:7071
} finally {
    # Cleanup background jobs
    $functionsJob | Stop-Job -PassThru | Remove-Job
    $viteJob | Stop-Job -PassThru | Remove-Job
    Write-Host "All services stopped." -ForegroundColor Cyan
}
