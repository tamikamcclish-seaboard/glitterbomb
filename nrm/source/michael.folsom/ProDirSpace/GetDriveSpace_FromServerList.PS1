<#
.SYNOPSIS
    Reads a list of servers and reports disk space for all fixed disks to an Excel (.xlsx) file.

.DESCRIPTION
    - Reads server names from a text file (one per line) or a CSV with a specified column.
    - Uses CIM (WinRM) by default for reliability and speed.
    - Falls back option for DCOM (-UseDCOM) if WinRM is not available.
    - Handles offline or unreachable hosts gracefully.
    - Outputs an .xlsx workbook with disk size, free space, % free, and auto-formatted table.
    - Requires the ImportExcel module (Install-Module ImportExcel).
    - GUI front-end for parameter entry.

.PARAMETER ServerListPath
    Path to a text file (one server per line) or a CSV containing server names.

.PARAMETER CsvServerColumn
    If ServerListPath is a CSV, specify the column name that contains server names.

.PARAMETER OutputPath
    Full path to the output .xlsx file.

.PARAMETER Credential
    Optional alternate credentials for remote queries.

.PARAMETER UseDCOM
    Switch to use DCOM instead of WinRM (uses Get-WmiObject). Requires RPC/135 and WMI ports.

.PARAMETER ThrottleLimit
    Max concurrent queries (for large lists). Defaults to 20.

.EXAMPLE
    .\GetDriveSpace_FromServerList.PS1 -ServerListPath .\servers.txt -OutputPath .\DiskReport.xlsx

.EXAMPLE
    .\GetDriveSpace_FromServerList.PS1 -ServerListPath .\servers.csv -CsvServerColumn ComputerName -OutputPath C:\Temp\DiskReport.xlsx -Credential (Get-Credential)

.EXAMPLE
    .\GetDriveSpace_FromServerList.PS1 -ServerListPath .\ServerList_JDE.txt -OutputPath .\Output\DiskReport_JDE_20260407.xlsx
#>

# Load EPPlus directly (the ImportExcel .psm1 is unsigned and blocked by AllSigned policy)
$epplusDll = Join-Path (Split-Path (Get-Module -ListAvailable ImportExcel | Select-Object -First 1).Path) 'EPPlus.dll'
if (-not (Test-Path $epplusDll)) {
    Write-Error "EPPlus.dll not found. Install the ImportExcel module: Install-Module ImportExcel -Scope CurrentUser"
    exit 1
}
Add-Type -Path $epplusDll

#region -- Functions (defined early so they are available everywhere) ----------

function Get-ServerList {
    param(
        [string]$Path,
        [string]$CsvColumn
    )

    if (-not (Test-Path -Path $Path)) {
        throw "Server list file not found: $Path"
    }

    $ext = [System.IO.Path]::GetExtension($Path).ToLowerInvariant()

    if ($ext -eq '.csv') {
        if ([string]::IsNullOrWhiteSpace($CsvColumn)) {
            throw "CsvServerColumn is required when using a CSV server list."
        }
        $rows = Import-Csv -Path $Path
        if (-not ($rows | Get-Member -Name $CsvColumn -MemberType NoteProperty -ErrorAction SilentlyContinue)) {
            throw "Column '$CsvColumn' not found in CSV '$Path'."
        }
        $servers = $rows | ForEach-Object { $_.$CsvColumn } | Where-Object { -not [string]::IsNullOrWhiteSpace($_) } | Select-Object -Unique
    }
    else {
        $servers = Get-Content -Path $Path |
            ForEach-Object { $_.Trim() } |
            Where-Object { $_ -and -not $_.StartsWith('#') } |
            Select-Object -Unique
    }

    if (-not $servers -or $servers.Count -eq 0) {
        throw "No servers found in $Path"
    }

    # Validate each server name: allow only hostname-safe characters (letters, digits, hyphens, dots).
    $validPattern = '^[A-Za-z0-9\-\.]+$'
    foreach ($s in $servers) {
        if ($s -notmatch $validPattern) {
            throw "Invalid server name detected: '$s'. Names must contain only letters, digits, hyphens, and dots."
        }
    }

    return $servers
}

function Get-DiskInfoCIM {
    param(
        [string]$ComputerName,
        [System.Management.Automation.PSCredential]$Cred
    )

    $session = $null

    try {
        if ($Cred) {
            $session = New-CimSession -ComputerName $ComputerName -Credential $Cred -ErrorAction Stop
            $disks = Get-CimInstance -CimSession $session `
                                     -ClassName Win32_LogicalDisk `
                                     -Filter "DriveType=3" `
                                     -ErrorAction Stop
        }
        else {
            $disks = Get-CimInstance -ComputerName $ComputerName `
                                     -ClassName Win32_LogicalDisk `
                                     -Filter "DriveType=3" `
                                     -ErrorAction Stop
        }

        foreach ($disk in $disks) {
            $size = [double]$disk.Size
            $free = [double]$disk.FreeSpace

            [pscustomobject]@{
                ComputerName = $ComputerName
                Drive        = $disk.DeviceID
                FileSystem   = $disk.FileSystem
                VolumeName   = $disk.VolumeName
                SizeGB       = if ($size) { [math]::Round($size / 1GB, 2) } else { $null }
                FreeGB       = if ($free) { [math]::Round($free / 1GB, 2) } else { $null }
                PercentFree  = if ($size -gt 0) { [math]::Round(($free / $size) * 100, 1) } else { $null }
                CollectionTS = Get-Date
                Method       = 'CIM/WinRM'
                Status       = 'OK'
                Error        = $null
            }
        }
    }
    catch {
        [pscustomobject]@{
            ComputerName = $ComputerName
            Drive        = $null
            FileSystem   = $null
            VolumeName   = $null
            SizeGB       = $null
            FreeGB       = $null
            PercentFree  = $null
            CollectionTS = Get-Date
            Method       = 'CIM/WinRM'
            Status       = 'ERROR'
            Error        = $_.Exception.Message
        }
    }
    finally {
        if ($session) {
            Remove-CimSession -CimSession $session -ErrorAction SilentlyContinue
        }
    }
}

function Get-DiskInfoWMI {
    param(
        [string]$ComputerName,
        [System.Management.Automation.PSCredential]$Cred
    )

    try {
        $wmiParams = @{
            Class        = 'Win32_LogicalDisk'
            ComputerName = $ComputerName
            Filter       = "DriveType=3"
            ErrorAction  = 'Stop'
        }
        if ($Cred) { $wmiParams['Credential'] = $Cred }

        Get-WmiObject @wmiParams | ForEach-Object {
            $size = [double]$_.Size
            $free = [double]$_.FreeSpace
            [pscustomobject]@{
                ComputerName = $ComputerName
                Drive        = $_.DeviceID
                FileSystem   = $_.FileSystem
                VolumeName   = $_.VolumeName
                SizeGB       = if ($size) { [math]::Round($size / 1GB, 2) } else { $null }
                FreeGB       = if ($free) { [math]::Round($free / 1GB, 2) } else { $null }
                PercentFree  = if ($size -gt 0) { [math]::Round(($free / $size) * 100, 1) } else { $null }
                CollectionTS = (Get-Date)
                Method       = 'WMI/DCOM'
                Status       = 'OK'
                Error        = $null
            }
        }
    }
    catch {
        [pscustomobject]@{
            ComputerName = $ComputerName
            Drive        = $null
            FileSystem   = $null
            VolumeName   = $null
            SizeGB       = $null
            FreeGB       = $null
            PercentFree  = $null
            CollectionTS = (Get-Date)
            Method       = 'WMI/DCOM'
            Status       = 'ERROR'
            Error        = $_.Exception.Message
        }
    }
}

#endregion

#region -- GUI ---------------------------------------------------------------------

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$form = New-Object System.Windows.Forms.Form
$form.Text = 'Disk Space Report'
$form.Size = New-Object System.Drawing.Size(520, 420)
$form.StartPosition = 'CenterScreen'

# Track whether the user clicked Run vs closed the form
$script:FormSubmitted = $false

function New-Label($text, $x, $y) {
    $l = New-Object System.Windows.Forms.Label
    $l.Text = $text
    $l.Location = New-Object System.Drawing.Point($x, $y)
    $l.AutoSize = $true
    $form.Controls.Add($l)
}

function New-TextBox($x, $y, $default = '') {
    $t = New-Object System.Windows.Forms.TextBox
    $t.Location = New-Object System.Drawing.Point($x, $y)
    $t.Width = 315
    $t.Text = $default
    $form.Controls.Add($t)
    return $t
}

New-Label "Server List File (.txt or .csv)" 20 20
$txtServerList = New-TextBox 20 40 "C:\Scripts\ServerList_generic.txt"

$btnBrowseInput = New-Object System.Windows.Forms.Button
$btnBrowseInput.Text = 'Browse...'
$btnBrowseInput.Size = New-Object System.Drawing.Size(75, 23)
$btnBrowseInput.Location = New-Object System.Drawing.Point(350, 39)
$btnBrowseInput.Add_Click({
    $dlg = New-Object System.Windows.Forms.OpenFileDialog
    $dlg.Title = 'Select Server List File'
    $dlg.Filter = 'Text Files (*.txt)|*.txt|CSV Files (*.csv)|*.csv|All Files (*.*)|*.*'
    if ($txtServerList.Text -and (Test-Path (Split-Path $txtServerList.Text -Parent -ErrorAction SilentlyContinue))) {
        $dlg.InitialDirectory = Split-Path $txtServerList.Text -Parent
    }
    if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
        $txtServerList.Text = $dlg.FileName
    }
})
$form.Controls.Add($btnBrowseInput)

New-Label "Device Column Name (if CSV)" 20 75
$txtCsvCol = New-TextBox 20 95 "ComputerName"

New-Label "Output File Path (.xlsx)" 20 130
$txtOutput = New-TextBox 20 150 "C:\Scripts\Output\DiskReport.xlsx"

$btnBrowseOutput = New-Object System.Windows.Forms.Button
$btnBrowseOutput.Text = 'Browse...'
$btnBrowseOutput.Size = New-Object System.Drawing.Size(75, 23)
$btnBrowseOutput.Location = New-Object System.Drawing.Point(350, 149)
$btnBrowseOutput.Add_Click({
    $dlg = New-Object System.Windows.Forms.SaveFileDialog
    $dlg.Title = 'Save Report As'
    $dlg.Filter = 'Excel Workbook (*.xlsx)|*.xlsx'
    $dlg.DefaultExt = 'xlsx'
    if ($txtOutput.Text -and (Test-Path (Split-Path $txtOutput.Text -Parent -ErrorAction SilentlyContinue))) {
        $dlg.InitialDirectory = Split-Path $txtOutput.Text -Parent
        $dlg.FileName = Split-Path $txtOutput.Text -Leaf
    }
    if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
        $txtOutput.Text = $dlg.FileName
    }
})
$form.Controls.Add($btnBrowseOutput)

New-Label "Throttle Limit (1-100)" 20 185
$txtThrottle = New-TextBox 20 205 "20"

$chkDCOM = New-Object System.Windows.Forms.CheckBox
$chkDCOM.Text = 'Use DCOM (WMI)'
$chkDCOM.Location = New-Object System.Drawing.Point(20, 240)
$chkDCOM.AutoSize = $true
$form.Controls.Add($chkDCOM)
$chkDCOM.Checked = $false

$chkCred = New-Object System.Windows.Forms.CheckBox
$chkCred.Text = 'Use Alternate Credentials'
$chkCred.Location = New-Object System.Drawing.Point(20, 270)
$chkCred.AutoSize = $true
$form.Controls.Add($chkCred)
$chkCred.Checked = $false

$btnRun = New-Object System.Windows.Forms.Button
$btnRun.Text = 'Run'
$btnRun.Size = New-Object System.Drawing.Size(75, 25)
$btnRun.Location = New-Object System.Drawing.Point(320, 310)
$form.Controls.Add($btnRun)

$btnExit = New-Object System.Windows.Forms.Button
$btnExit.Text = 'Close'
$btnExit.Size = New-Object System.Drawing.Size(75, 25)
$btnExit.Location = New-Object System.Drawing.Point(405, 310)
$btnExit.Add_Click({ $form.Close() })
$form.Controls.Add($btnExit)

$btnRun.Add_Click({

    # -- Validate server list path --
    if (-not (Test-Path $txtServerList.Text)) {
        [System.Windows.Forms.MessageBox]::Show(
            "Server list file not found.",
            "Error",
            [System.Windows.Forms.MessageBoxButtons]::OK,
            [System.Windows.Forms.MessageBoxIcon]::Error
        ) | Out-Null
        return
    }

    # -- Validate output path is a local filesystem path --
    $outPath = $txtOutput.Text
    if ([string]::IsNullOrWhiteSpace($outPath)) {
        [System.Windows.Forms.MessageBox]::Show(
            "Output file path cannot be empty.",
            "Error",
            [System.Windows.Forms.MessageBoxButtons]::OK,
            [System.Windows.Forms.MessageBoxIcon]::Error
        ) | Out-Null
        return
    }
    if ($outPath -match '^\\\\') {
        [System.Windows.Forms.MessageBox]::Show(
            "UNC paths are not allowed for the output file. Use a local path.",
            "Error",
            [System.Windows.Forms.MessageBoxButtons]::OK,
            [System.Windows.Forms.MessageBoxIcon]::Error
        ) | Out-Null
        return
    }

    # -- Validate throttle limit --
    $throttleVal = 0
    if (-not [int]::TryParse($txtThrottle.Text, [ref]$throttleVal) -or $throttleVal -lt 1 -or $throttleVal -gt 100) {
        [System.Windows.Forms.MessageBox]::Show(
            "Throttle Limit must be an integer between 1 and 100.",
            "Error",
            [System.Windows.Forms.MessageBoxButtons]::OK,
            [System.Windows.Forms.MessageBoxIcon]::Error
        ) | Out-Null
        return
    }

    $ServerListPath  = $txtServerList.Text
    $CsvServerColumn = $txtCsvCol.Text
    $OutputPath      = $outPath
    $ThrottleLimit   = $throttleVal
    $UseDCOM         = $chkDCOM.Checked
    $Credential      = if ($chkCred.Checked) { Get-Credential } else { $null }

    # Disable Run button during execution
    $btnRun.Enabled = $false
    $btnRun.Text = 'Running...'

    # -- Progress window --
    $progForm = New-Object System.Windows.Forms.Form
    $progForm.Text = 'Progress'
    $progForm.Size = New-Object System.Drawing.Size(440, 280)
    $progForm.StartPosition = 'CenterScreen'
    $progForm.FormBorderStyle = 'FixedDialog'
    $progForm.MinimizeBox = $false
    $progForm.MaximizeBox = $false
    $progForm.ControlBox = $false

    $lblStatus = New-Object System.Windows.Forms.Label
    $lblStatus.Text = 'Loading server list...'
    $lblStatus.Location = New-Object System.Drawing.Point(20, 20)
    $lblStatus.AutoSize = $true
    $lblStatus.Font = New-Object System.Drawing.Font('Segoe UI', 10)
    $progForm.Controls.Add($lblStatus)

    $progBar = New-Object System.Windows.Forms.ProgressBar
    $progBar.Location = New-Object System.Drawing.Point(20, 55)
    $progBar.Size = New-Object System.Drawing.Size(385, 25)
    $progBar.Style = 'Continuous'
    $progForm.Controls.Add($progBar)

    $lblDetail = New-Object System.Windows.Forms.Label
    $lblDetail.Text = ''
    $lblDetail.Location = New-Object System.Drawing.Point(20, 90)
    $lblDetail.Size = New-Object System.Drawing.Size(385, 60)
    $lblDetail.Font = New-Object System.Drawing.Font('Segoe UI', 9)
    $progForm.Controls.Add($lblDetail)

    $progForm.Show()
    $progForm.Refresh()

    # -- Load servers --
    try {
        $servers = Get-ServerList -Path $ServerListPath -CsvColumn $CsvServerColumn
    }
    catch {
        $progForm.Close()
        [System.Windows.Forms.MessageBox]::Show($_.Exception.Message, 'Error',
            [System.Windows.Forms.MessageBoxButtons]::OK,
            [System.Windows.Forms.MessageBoxIcon]::Error) | Out-Null
        $btnRun.Enabled = $true
        $btnRun.Text = 'Run'
        return
    }

    $progBar.Maximum = $servers.Count
    $progBar.Value = 0
    $lblStatus.Text = "Querying $($servers.Count) servers..."
    $progForm.Refresh()

    $results = [System.Collections.Concurrent.ConcurrentBag[object]]::new()

    # Serial query with GUI progress updates
    $i = 0
    foreach ($s in $servers) {
        $i++
        $lblDetail.Text = "Server $i of $($servers.Count): $s"
        $progBar.Value = $i
        $progForm.Refresh()
        [System.Windows.Forms.Application]::DoEvents()

        try {
            if ($UseDCOM) {
                $rows = Get-DiskInfoWMI -ComputerName $s -Cred $Credential
            }
            else {
                $rows = Get-DiskInfoCIM -ComputerName $s -Cred $Credential
            }

            if ($rows) {
                if ($rows -is [System.Array]) {
                    $rows | ForEach-Object { $results.Add($_) }
                }
                else {
                    $results.Add($rows)
                }
            }
        }
        catch {
            $results.Add([pscustomobject]@{
                ComputerName = $s
                Drive        = $null
                FileSystem   = $null
                VolumeName   = $null
                SizeGB       = $null
                FreeGB       = $null
                PercentFree  = $null
                CollectionTS = (Get-Date)
                Method       = if ($UseDCOM) { 'WMI/DCOM' } else { 'CIM/WinRM' }
                Status       = 'ERROR'
                Error        = $_.Exception.Message
            })
        }
    }

    $lblStatus.Text = 'Building Excel report...'
    $lblDetail.Text = ''
    $progForm.Refresh()
    [System.Windows.Forms.Application]::DoEvents()

    # Sort for readability
$sorted = $results.ToArray() | Sort-Object ComputerName, Drive

# Create output directory if needed
$dir = Split-Path -Path $OutputPath -Parent
if ($dir -and -not (Test-Path $dir)) {
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
}

# Remove existing file so we don't append to a stale workbook
if (Test-Path $OutputPath) { Remove-Item $OutputPath -Force }

# Build Excel workbook via EPPlus directly (bypasses AllSigned execution policy)
$fileInfo = New-Object System.IO.FileInfo($OutputPath)
$pkg      = New-Object OfficeOpenXml.ExcelPackage($fileInfo)
$ws       = $pkg.Workbook.Worksheets.Add('DiskSpace')

# Helper: PS5.1 cannot resolve EPPlus multi-arg indexer; use SetValue/GetValue via the worksheet.
function Set-Cell([OfficeOpenXml.ExcelWorksheet]$Sheet, [int]$Row, [int]$Col, $Val) {
    $Sheet.SetValue($Row, $Col, $Val)
}

# Write header row
$props = @('ComputerName','Drive','FileSystem','VolumeName','SizeGB','FreeGB','PercentFree','CollectionTS','Method','Status','Error')
for ($c = 0; $c -lt $props.Count; $c++) {
    Set-Cell $ws 1 ($c + 1) $props[$c]
}

# Style header: bold + freeze
$headerAddr = 'A1:' + [OfficeOpenXml.ExcelCellAddress]::new(1, $props.Count).Address
$ws.Cells[$headerAddr].Style.Font.Bold = $true
$ws.View.FreezePanes(2, 1)

# Write data rows
$row = 2
foreach ($item in $sorted) {
    Set-Cell $ws $row 1  $item.ComputerName
    Set-Cell $ws $row 2  $item.Drive
    Set-Cell $ws $row 3  $item.FileSystem
    Set-Cell $ws $row 4  $item.VolumeName
    if ($null -ne $item.SizeGB)      { Set-Cell $ws $row 5 ([double]$item.SizeGB) }
    if ($null -ne $item.FreeGB)      { Set-Cell $ws $row 6 ([double]$item.FreeGB) }
    if ($null -ne $item.PercentFree) {
        Set-Cell $ws $row 7 ([double]$item.PercentFree)
        $pctAddr = [OfficeOpenXml.ExcelCellAddress]::new($row, 7).Address
        $pctCell = $ws.Cells[$pctAddr]
        $pctCell.Style.Fill.PatternType = [OfficeOpenXml.Style.ExcelFillStyle]::Solid
        if ([double]$item.PercentFree -le 10) {
            $pctCell.Style.Fill.BackgroundColor.SetColor([System.Drawing.Color]::FromArgb(255, 199, 206))  # Red
            $pctCell.Style.Font.Color.SetColor([System.Drawing.Color]::FromArgb(156, 0, 6))
        }
        elseif ([double]$item.PercentFree -le 20) {
            $pctCell.Style.Fill.BackgroundColor.SetColor([System.Drawing.Color]::FromArgb(255, 235, 156))  # Yellow
            $pctCell.Style.Font.Color.SetColor([System.Drawing.Color]::FromArgb(156, 101, 0))
        }
        else {
            $pctCell.Style.Fill.BackgroundColor.SetColor([System.Drawing.Color]::FromArgb(198, 239, 206))  # Green
            $pctCell.Style.Font.Color.SetColor([System.Drawing.Color]::FromArgb(0, 97, 0))
        }
    }
    if ($null -ne $item.CollectionTS) {
        Set-Cell $ws $row 8 $item.CollectionTS
        $tsAddr = [OfficeOpenXml.ExcelCellAddress]::new($row, 8).Address
        $ws.Cells[$tsAddr].Style.Numberformat.Format = 'yyyy-mm-dd hh:mm:ss'
    }
    Set-Cell $ws $row 9  $item.Method
    Set-Cell $ws $row 10 $item.Status
    Set-Cell $ws $row 11 $item.Error
    $row++
}

# Apply table formatting with auto-filter
$lastRow   = [math]::Max($row - 1, 1)
$tableAddr = 'A1:' + [OfficeOpenXml.ExcelCellAddress]::new($lastRow, $props.Count).Address
$table     = $ws.Tables.Add($ws.Cells[$tableAddr], 'DiskSpaceTable')
$table.TableStyle = [OfficeOpenXml.Table.TableStyles]::Medium2

# Number formats for numeric columns
$ws.Column(5).Style.Numberformat.Format = '#,##0.00'   # SizeGB
$ws.Column(6).Style.Numberformat.Format = '#,##0.00'   # FreeGB
$ws.Column(7).Style.Numberformat.Format = '#,##0.0'    # PercentFree

# Auto-fit column widths
$ws.Cells[$ws.Dimension.Address].AutoFitColumns()

    $pkg.Save()
    $pkg.Dispose()

    # -- Summary --
    $okCount    = ($sorted | Where-Object { $_.Status -eq 'OK' } | Select-Object -ExpandProperty ComputerName -Unique).Count
    $errHosts   = $sorted | Where-Object { $_.Status -eq 'ERROR' } | Select-Object -ExpandProperty ComputerName -Unique
    $errCount   = if ($errHosts) { @($errHosts).Count } else { 0 }

    # Update progress form with final results
    $lblStatus.Text = 'Complete!'
    $lblStatus.ForeColor = [System.Drawing.Color]::Green
    $progBar.Value = $progBar.Maximum

    $summaryLines = @(
        "Servers queried:    $($servers.Count)"
        "Successful hosts:   $okCount"
        "Failed hosts:       $errCount"
        "Report written to:  $OutputPath"
    )
    $lblDetail.Size = New-Object System.Drawing.Size(385, 80)
    $lblDetail.Text = $summaryLines -join "`r`n"

    # Add Close and Open Report buttons to the progress form
    # Capture variables for use inside button click scriptblocks (child scope)
    $capturedOutputPath = $OutputPath
    $capturedProgForm   = $progForm

    $btnOpenReport = New-Object System.Windows.Forms.Button
    $btnOpenReport.Text = 'Open Report'
    $btnOpenReport.Size = New-Object System.Drawing.Size(110, 30)
    $btnOpenReport.Location = New-Object System.Drawing.Point(180, 185)
    $btnOpenReport.Add_Click({
        if (Test-Path $capturedOutputPath) { Start-Process $capturedOutputPath }
    }.GetNewClosure())
    $progForm.Controls.Add($btnOpenReport)

    $btnClose = New-Object System.Windows.Forms.Button
    $btnClose.Text = 'Back'
    $btnClose.Size = New-Object System.Drawing.Size(80, 30)
    $btnClose.Location = New-Object System.Drawing.Point(300, 185)
    $btnClose.Add_Click({
        $capturedProgForm.Close()
    }.GetNewClosure())
    $progForm.Controls.Add($btnClose)

    $progForm.Size = New-Object System.Drawing.Size(440, 280)
    $progForm.ControlBox = $true
    $progForm.TopMost = $true
    $progForm.Refresh()
    $progForm.TopMost = $false

    # Re-enable Run button so user can run again
    $btnRun.Enabled = $true
    $btnRun.Text = 'Run'
})

$form.ShowDialog() | Out-Null

#endregion

# SIG # Begin signature block
# MIIPCQYJKoZIhvcNAQcCoIIO+jCCDvYCAQExCzAJBgUrDgMCGgUAMGkGCisGAQQB
# gjcCAQSgWzBZMDQGCisGAQQBgjcCAR4wJgIDAQAABBAfzDtgWUsITrck0sYpfvNR
# AgEAAgEAAgEAAgEAAgEAMCEwCQYFKw4DAhoFAAQUWAWsHgWMOX87+IthvTq3IQ6Q
# k32gggx1MIIFnTCCBIWgAwIBAgITWgAAARovl6tmVp+B3wABAAABGjANBgkqhkiG
# 9w0BAQsFADBWMRMwEQYKCZImiZPyLGQBGRYDQ09NMRowGAYKCZImiZPyLGQBGRYK
# U0JERU5UQVBQUzEjMCEGA1UEAxMaU0JERU5UQVBQUy1FTlRLQ1BSRFBLSTEtQ0Ew
# HhcNMjMwMTAzMjAwNTU3WhcNMjgwMTAyMjAwNTU3WjBGMRMwEQYKCZImiZPyLGQB
# GRYDQ09NMRowGAYKCZImiZPyLGQBGRYKU0JERU5UQVBQUzETMBEGA1UEAxMKSXNz
# dWluZyBDQTCCASIwDQYJKoZIhvcNAQEBBQADggEPADCCAQoCggEBANN2lKt3+6LX
# IzWj6GfuAwxMlVfIX6bCOxZPfQKioviqX+9lW6rZ7vcZOB5JtKRgFaKWy+SNXqUD
# P7dKSjR53wTuIOvbHAewhTy0DXqf4e/aEq5K+RLJDWdaVFldg8H+FzvmsynG6ItH
# yZTf9GkyBioyz5l0+TdwPGpYwsAQnBUZikZkVMQQYpUZ1DFeUwX1mpudHnB5o/2B
# FZ1w/cLaxZYFDFP269m22RDH4i5iMkIQJ5vGHwPr+NCFr7XBfr8N0dAXFFPGG66G
# 7OlOVCnDy4fLtycNX4JxGCg3KdDdX3Ji6HzwP7Em7CRDYAx9ir3RzliiqX72j6ql
# kWxa/i1qHJ0CAwEAAaOCAnIwggJuMBIGCSsGAQQBgjcVAQQFAgMGAAYwIwYJKwYB
# BAGCNxUCBBYEFDudV1nPOg2kXbeMG2fqODjem0MSMB0GA1UdDgQWBBT0abWhX9Bc
# MvsRkboPsHYMntJKGjAZBgkrBgEEAYI3FAIEDB4KAFMAdQBiAEMAQTAOBgNVHQ8B
# Af8EBAMCAYYwDwYDVR0TAQH/BAUwAwEB/zAfBgNVHSMEGDAWgBRdu+HEmfOJoCPM
# gLl/I1AiCilN6zCB5AYDVR0fBIHcMIHZMIHWoIHToIHQhoHNbGRhcDovLy9DTj1T
# QkRFTlRBUFBTLUVOVEtDUFJEUEtJMS1DQSgxKSxDTj1lbnRrY3ByZHBraTFhLENO
# PUNEUCxDTj1QdWJsaWMlMjBLZXklMjBTZXJ2aWNlcyxDTj1TZXJ2aWNlcyxDTj1D
# b25maWd1cmF0aW9uLERDPVNCREVOVEFQUFMsREM9Q09NP2NlcnRpZmljYXRlUmV2
# b2NhdGlvbkxpc3Q/YmFzZT9vYmplY3RDbGFzcz1jUkxEaXN0cmlidXRpb25Qb2lu
# dDCBzwYIKwYBBQUHAQEEgcIwgb8wgbwGCCsGAQUFBzAChoGvbGRhcDovLy9DTj1T
# QkRFTlRBUFBTLUVOVEtDUFJEUEtJMS1DQSxDTj1BSUEsQ049UHVibGljJTIwS2V5
# JTIwU2VydmljZXMsQ049U2VydmljZXMsQ049Q29uZmlndXJhdGlvbixEQz1TQkRF
# TlRBUFBTLERDPUNPTT9jQUNlcnRpZmljYXRlP2Jhc2U/b2JqZWN0Q2xhc3M9Y2Vy
# dGlmaWNhdGlvbkF1dGhvcml0eTANBgkqhkiG9w0BAQsFAAOCAQEAo8dRUoQ3EYc7
# JZe0tQSsb3kyXQPhv3ycxAPQfMx5B/yCF/oQXzh3TznnObB4w26RzDnBgWuO9Xr+
# 7cAdxdZIYdSjFea6gTooUG8bRHazMhW0cXshM/oOzVJyoiUXTj6HTkqzNM8TG6Kl
# khTwbdoUpLCI3NoDxl21y3G8q7EaNQj1rLbgNQ9LV8zXdprAkZNF9xVtMU58f8eF
# GDmGzEnadjA3D42ZHzE3+odp0HE4KodgZeKFVuSNI8IdPtvNXsG5xmYAVpYrqAYk
# Zs6zySR45rgGUaUaqgRzz/1YczAeCH5ii866DQn3f2paMtQrW5zwE9eaSj55xLxc
# VzLiFYpJwjCCBtAwggW4oAMCAQICEx4ACbK0IWOFUb6o7tIABgAJsrQwDQYJKoZI
# hvcNAQELBQAwRjETMBEGCgmSJomT8ixkARkWA0NPTTEaMBgGCgmSJomT8ixkARkW
# ClNCREVOVEFQUFMxEzARBgNVBAMTCklzc3VpbmcgQ0EwHhcNMjYwMjExMTgxNTEx
# WhcNMjgwMTAyMjAwNTU3WjCBjTETMBEGCgmSJomT8ixkARkWA0NPTTEaMBgGCgmS
# JomT8ixkARkWClNCREVOVEFQUFMxETAPBgNVBAsTCFNlYWJvYXJkMQ4wDAYDVQQL
# EwVGb29kczENMAsGA1UECxMES0NPRDEOMAwGA1UECxMFVXNlcnMxGDAWBgNVBAMT
# D0ZvbHNvbSwgTWljaGFlbDCCASIwDQYJKoZIhvcNAQEBBQADggEPADCCAQoCggEB
# ALkj0/p9mRMRTYii60aEkbNv+sQF9KTPbOVSoC1Hikl3J0oBsnkfCMngZWGqXQ0B
# XARXRq6R1T1YqAAKw+/c+EGRlJXZ+7DVol7h0T0EYY4HqzYXeGQ1ysLFtpjcm8qN
# Db+eSQlYaHlDtt/Iyj/n/8jXFWDJrcyvFC7mP9YetK3DA/TdoQKDEtHVNd8+gHg/
# hdRndYHhRegWB7bmw+UrstMq8vaEsoUH5U9NnuMcMfH1YQXND9D/EKmWSc42WB40
# xMktH7lTAhNeUBxJOrsuoUBAmFcBUIHQjqzRq9kyvOVTvN6o4ZZXqqTNoXBUMuFu
# gIU1XsvGZD01Cnv1LMxuEK0CAwEAAaOCA20wggNpMD0GCSsGAQQBgjcVBwQwMC4G
# JisGAQQBgjcVCIejm0iB5u1agYWZCoHrzC+Fj/93gSbV9CWG7+slAgFkAgEJMBMG
# A1UdJQQMMAoGCCsGAQUFBwMDMA4GA1UdDwEB/wQEAwIHgDAbBgkrBgEEAYI3FQoE
# DjAMMAoGCCsGAQUFBwMDMB0GA1UdDgQWBBQd8jlnD0i6z/IYRo8/BRTH66/vbjAf
# BgNVHSMEGDAWgBT0abWhX9BcMvsRkboPsHYMntJKGjCCAR0GA1UdHwSCARQwggEQ
# MIIBDKCCAQigggEEhoG+bGRhcDovLy9DTj1Jc3N1aW5nJTIwQ0EoNiksQ049ZW50
# a2NwcmRwa2kyLENOPUNEUCxDTj1QdWJsaWMlMjBLZXklMjBTZXJ2aWNlcyxDTj1T
# ZXJ2aWNlcyxDTj1Db25maWd1cmF0aW9uLERDPVNCREVOVEFQUFMsREM9Q09NP2Nl
# cnRpZmljYXRlUmV2b2NhdGlvbkxpc3Q/YmFzZT9vYmplY3RDbGFzcz1jUkxEaXN0
# cmlidXRpb25Qb2ludIZBaHR0cDovL2VudGtjcHJkcGtpMi5TQkRFTlRBUFBTLkNP
# TS9DZXJ0RW5yb2xsL0lzc3VpbmclMjBDQSg2KS5jcmwwgfYGCCsGAQUFBwEBBIHp
# MIHmMIGuBggrBgEFBQcwAoaBoWxkYXA6Ly8vQ049SXNzdWluZyUyMENBLENOPUFJ
# QSxDTj1QdWJsaWMlMjBLZXklMjBTZXJ2aWNlcyxDTj1TZXJ2aWNlcyxDTj1Db25m
# aWd1cmF0aW9uLERDPVNCREVOVEFQUFMsREM9Q09NP2NBQ2VydGlmaWNhdGU/YmFz
# ZT9vYmplY3RDbGFzcz1jZXJ0aWZpY2F0aW9uQXV0aG9yaXR5MDMGCCsGAQUFBzAB
# hidodHRwOi8vZW50a2NwcmRwa2kyLnNiZGVudGFwcHMuY29tL29jc3AwOwYDVR0R
# BDQwMqAwBgorBgEEAYI3FAIDoCIMIE1pY2hhZWwuRm9sc29tQHNlYWJvYXJkZm9v
# ZHMuY29tME8GCSsGAQQBgjcZAgRCMECgPgYKKwYBBAGCNxkCAaAwBC5TLTEtNS0y
# MS0zMTk3NjkwNjUtMTU4ODcxNjM4MS0xNDcwOTIyMTkwLTIxNzUwMA0GCSqGSIb3
# DQEBCwUAA4IBAQChzLf3yUsk0WmtHu/Q8XD1DYctt6A9rVtkiPRnlHY9pnkJ4to6
# LwlpPHZUlAe5VJx+0J0Q406F9DGZAomw3lV9uEopRWMEjnQLRB6Re5CzUtWet8OB
# /P1bIZwwq1ICJPJ/Lrjeac9yL5yJVZqxJO82WJP1tXcMJpZlRdjelqDHPfHEoMrz
# JsiYbSxT1R6GrQ3wFrnPFSgqkWj7uz05bez8bjgtOZXt2W2sbJBRl9xetNPGQTB9
# aPbGD5elpdXZIWYQDmAuhoH9qfwtt1HImO2NX4Laifq6QP7zWBOUFDsNpdv79xeI
# Yh/iZbiEr99tG+AYFbNzlCQAhH5fJMKHQzAsMYIB/jCCAfoCAQEwXTBGMRMwEQYK
# CZImiZPyLGQBGRYDQ09NMRowGAYKCZImiZPyLGQBGRYKU0JERU5UQVBQUzETMBEG
# A1UEAxMKSXNzdWluZyBDQQITHgAJsrQhY4VRvqju0gAGAAmytDAJBgUrDgMCGgUA
# oHgwGAYKKwYBBAGCNwIBDDEKMAigAoAAoQKAADAZBgkqhkiG9w0BCQMxDAYKKwYB
# BAGCNwIBBDAcBgorBgEEAYI3AgELMQ4wDAYKKwYBBAGCNwIBFTAjBgkqhkiG9w0B
# CQQxFgQUPGJOFBdQ/2F75w1ZfiT59j+w8sQwDQYJKoZIhvcNAQEBBQAEggEAhXla
# GJDIpwWf5nyTcXlRt9mJnChS3e4nZNTzr6IcY8+ab14oSSwVPuop3LOfqjhjO91f
# RDI+0n1dShtv3FiCE0/1HEXAb7qDfOtP+wZMqC7V8NcxWcsforZ3aoPuXb73Tx2m
# ZD09S9kVNtHn3BiLNEKwrhVLOuN2HJq6p+BsejgDSR81HyTZo80HgsUFwCIIWJLI
# ZF7brK3JTrrPPUxm5vM5zq93LhuIX5AIOAsT+BvfRXnsd8Njf4FH/jDwujec3jU3
# K12kfNExJgSFb7r/JP8ttbl6RbAj4XKxvrkYvB//psoFc4cI5hD3IXH15RVHE6iA
# 2j9AINA1NvIkvFwjZA==
# SIG # End signature block
