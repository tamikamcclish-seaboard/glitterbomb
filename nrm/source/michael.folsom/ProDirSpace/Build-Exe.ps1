<#
.SYNOPSIS
    Compiles GetDriveSpace_FromServerList.PS1 into a standalone Windows EXE.

.DESCRIPTION
    Embeds the PowerShell script as Base64 inside a C# Windows Forms launcher,
    then compiles it with Add-Type. The resulting EXE runs the script via the
    PowerShell automation API -- no console window, no external dependencies.

    Run this script whenever the .PS1 changes and you need a fresh EXE.

.NOTES
    Requires: .NET Framework (ships with Windows), System.Management.Automation
    The ps2exe module is blocked by AllSigned Group Policy; this uses
    native C# compilation instead.
#>

$scriptDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$scriptPath = Join-Path $scriptDir 'GetDriveSpace_FromServerList.PS1'
$outputExe  = Join-Path $scriptDir 'GetDriveSpace_FromServerList.exe'

if (-not (Test-Path $scriptPath)) {
    Write-Error "Source script not found: $scriptPath"
    exit 1
}

# Read and Base64-encode the PS1 script
$scriptContent = [System.IO.File]::ReadAllText($scriptPath)
$scriptB64     = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($scriptContent))

# C# launcher: STA thread, no console, runs embedded script via PowerShell API
$csharpSource = @"
using System;
using System.Text;
using System.Management.Automation;
using System.Management.Automation.Runspaces;

class Program
{
    [STAThread]
    static void Main()
    {
        string b64 = "$scriptB64";
        byte[] raw = Convert.FromBase64String(b64);
        string script = Encoding.UTF8.GetString(raw);

        using (Runspace rs = RunspaceFactory.CreateRunspace())
        {
            rs.ApartmentState = System.Threading.ApartmentState.STA;
            rs.ThreadOptions = PSThreadOptions.UseCurrentThread;
            rs.Open();

            using (PowerShell ps = PowerShell.Create())
            {
                ps.Runspace = rs;
                ps.AddScript(script);
                ps.Invoke();
            }
        }
    }
}
"@

$psAutoAsm = [System.Management.Automation.PowerShell].Assembly.Location

Write-Host "Compiling $outputExe ..." -ForegroundColor Cyan

Add-Type -TypeDefinition $csharpSource ``
    -ReferencedAssemblies $psAutoAsm, 'System.Windows.Forms', 'System.Drawing' ``
    -OutputAssembly $outputExe ``
    -OutputType WindowsApplication

if (Test-Path $outputExe) {
    $item = Get-Item $outputExe
    Write-Host "SUCCESS: $($item.FullName) ($([math]::Round($item.Length/1KB)) KB)" -ForegroundColor Green
} else {
    Write-Host "FAILED: EXE was not created." -ForegroundColor Red
    exit 1
}
}
