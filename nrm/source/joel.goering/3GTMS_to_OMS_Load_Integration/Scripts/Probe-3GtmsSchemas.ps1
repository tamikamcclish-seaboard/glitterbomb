# Probe 3GTMS API for XSD Schema Files
# This script attempts to retrieve XSD schema files from various potential locations

$ErrorActionPreference = "Continue"

# Configuration
$outputDir = "$PSScriptRoot\..\Schemas"
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null

Write-Host "=== 3GTMS Schema Probing Tool ===" -ForegroundColor Cyan
Write-Host ""

# ============================================================================
# 1. Try Schema Namespace URLs (from Integration Guide)
# ============================================================================
Write-Host "[1] Attempting to download from documented namespace URLs..." -ForegroundColor Yellow

$namespaceUrls = @(
    "http://schemas.3gtms.com/tms/v1/tns",
    "http://schemas.3gtms.com/tms/v1/common",
    "https://schemas.3gtms.com/tms/v1/tns",
    "https://schemas.3gtms.com/tms/v1/common"
)

foreach ($url in $namespaceUrls) {
    Write-Host "  Trying: $url" -NoNewline
    try {
        $response = Invoke-WebRequest -Uri $url -TimeoutSec 10 -ErrorAction Stop
        $filename = $url -replace ".*\/", "" -replace "[^a-zA-Z0-9]", "_"
        $outputPath = Join-Path $outputDir "$filename.xsd"
        $response.Content | Out-File -FilePath $outputPath -Encoding UTF8
        Write-Host " ✓ SUCCESS - Saved to $outputPath" -ForegroundColor Green
    }
    catch {
        Write-Host " ✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host ""

# ============================================================================
# 2. Try Common XSD File Patterns
# ============================================================================
Write-Host "[2] Attempting common XSD file path patterns..." -ForegroundColor Yellow

$baseUrls = @(
    "http://schemas.3gtms.com/tms/v1",
    "https://schemas.3gtms.com/tms/v1"
)

$schemaFiles = @(
    "LoadData.xsd",
    "Load.xsd",
    "OrderData.xsd",
    "Order.xsd",
    "Common.xsd",
    "CommonTypes.xsd",
    "3GTMSEnumType.xsd",
    "TradingPartner.xsd",
    "Location.xsd",
    "FreightBill.xsd",
    "Invoice.xsd"
)

foreach ($baseUrl in $baseUrls) {
    foreach ($file in $schemaFiles) {
        $url = "$baseUrl/$file"
        Write-Host "  Trying: $url" -NoNewline
        try {
            $response = Invoke-WebRequest -Uri $url -TimeoutSec 5 -ErrorAction Stop
            $outputPath = Join-Path $outputDir $file
            $response.Content | Out-File -FilePath $outputPath -Encoding UTF8
            Write-Host " ✓ SUCCESS - Saved to $outputPath" -ForegroundColor Green
        }
        catch {
            Write-Host " ✗ Not found" -ForegroundColor DarkGray
        }
    }
}

Write-Host ""

# ============================================================================
# 3. Try API Metadata Endpoints (requires credentials)
# ============================================================================
Write-Host "[3] Checking if you have 3GTMS API credentials..." -ForegroundColor Yellow

$host3gtms = Read-Host "  Enter 3GTMS host (e.g., your-company.3gtms.com) or press Enter to skip"

if ($host3gtms) {
    $username = Read-Host "  Enter API username"
    $password = Read-Host "  Enter API password" -AsSecureString
    $credential = New-Object System.Management.Automation.PSCredential($username, $password)
    
    # Common metadata/schema endpoints
    $metadataEndpoints = @(
        "https://$host3gtms/integration/rest/metadata",
        "https://$host3gtms/integration/rest/schema",
        "https://$host3gtms/integration/rest/schemas",
        "https://$host3gtms/integration/rest/xsd",
        "https://$host3gtms/integration/schema",
        "https://$host3gtms/api/schema"
    )
    
    foreach ($endpoint in $metadataEndpoints) {
        Write-Host "  Trying: $endpoint" -NoNewline
        try {
            $response = Invoke-WebRequest -Uri $endpoint -Credential $credential -TimeoutSec 10 -ErrorAction Stop
            Write-Host " ✓ FOUND - Status: $($response.StatusCode)" -ForegroundColor Green
            $filename = $endpoint -replace ".*\/", ""
            $outputPath = Join-Path $outputDir "$filename-response.xml"
            $response.Content | Out-File -FilePath $outputPath -Encoding UTF8
            Write-Host "    Saved response to: $outputPath" -ForegroundColor Green
        }
        catch {
            Write-Host " ✗ Not found" -ForegroundColor DarkGray
        }
    }
}
else {
    Write-Host "  Skipped (no credentials provided)" -ForegroundColor Gray
}

Write-Host ""

# ============================================================================
# 4. Try Sample Load Export to Extract Schema
# ============================================================================
Write-Host "[4] Alternative: Export a sample load to extract schema from XML..." -ForegroundColor Yellow

if ($host3gtms -and $credential) {
    $loadNum = Read-Host "  Enter a test Load Number to export (or press Enter to skip)"
    
    if ($loadNum) {
        $loadUrl = "https://$host3gtms/integration/rest/loads?loadNum=$loadNum&detailed=true"
        Write-Host "  Fetching: $loadUrl" -NoNewline
        try {
            $response = Invoke-WebRequest -Uri $loadUrl -Credential $credential -TimeoutSec 30 -ErrorAction Stop
            $outputPath = Join-Path $outputDir "Sample-Load-$loadNum.xml"
            $response.Content | Out-File -FilePath $outputPath -Encoding UTF8
            Write-Host " ✓ SUCCESS" -ForegroundColor Green
            Write-Host "    Saved sample load XML to: $outputPath" -ForegroundColor Green
            Write-Host "    You can reverse-engineer the XSD from this sample!" -ForegroundColor Cyan
        }
        catch {
            Write-Host " ✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
        }
    }
}

Write-Host ""

# ============================================================================
# Summary
# ============================================================================
Write-Host "=== Summary ===" -ForegroundColor Cyan

$foundFiles = Get-ChildItem -Path $outputDir -Filter "*.xsd" -ErrorAction SilentlyContinue
$sampleFiles = Get-ChildItem -Path $outputDir -Filter "*.xml" -ErrorAction SilentlyContinue

if ($foundFiles -or $sampleFiles) {
    Write-Host "✓ Success! Files saved to: $outputDir" -ForegroundColor Green
    Write-Host ""
    
    if ($foundFiles) {
        Write-Host "  XSD Schema Files:" -ForegroundColor Yellow
        $foundFiles | ForEach-Object { Write-Host "    - $($_.Name)" -ForegroundColor White }
    }
    
    if ($sampleFiles) {
        Write-Host "  Sample XML Files:" -ForegroundColor Yellow
        $sampleFiles | ForEach-Object { Write-Host "    - $($_.Name)" -ForegroundColor White }
    }
    
    Write-Host ""
    Write-Host "Next Steps:" -ForegroundColor Cyan
    Write-Host "  1. Review the downloaded files" -ForegroundColor White
    Write-Host "  2. If you got XSD files, use them to generate C# classes:" -ForegroundColor White
    Write-Host "     xsd.exe LoadData.xsd /classes /namespace:ThreeGTMS.Integration" -ForegroundColor Gray
    Write-Host "  3. If you only got XML samples, you can use Visual Studio to generate XSD:" -ForegroundColor White
    Write-Host "     XML -> Create Schema (Ctrl+Shift+Alt+X)" -ForegroundColor Gray
}
else {
    Write-Host "✗ No schema files found via automatic probing." -ForegroundColor Red
    Write-Host ""
    Write-Host "Recommended Actions:" -ForegroundColor Yellow
    Write-Host "  1. Log a Zendesk ticket with 3GTMS Support requesting XSD files" -ForegroundColor White
    Write-Host "  2. In your ticket, specifically ask for:" -ForegroundColor White
    Write-Host "     - LoadData.xsd" -ForegroundColor Gray
    Write-Host "     - Common.xsd (or CommonTypes.xsd)" -ForegroundColor Gray
    Write-Host "     - 3GTMSEnumType.xsd" -ForegroundColor Gray
    Write-Host "  3. Once received, place them in: $outputDir" -ForegroundColor White
}

Write-Host ""
Write-Host "Script complete." -ForegroundColor Cyan
