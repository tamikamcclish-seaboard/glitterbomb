' LegalLens v1.0 — Start server minimized
' Double-click this to start the server in a minimized window.
' To stop: find "LegalLens" in the taskbar and close it, or run Uninstall-LegalLens.bat

Set WshShell = CreateObject("WScript.Shell")
WshShell.Run """" & Replace(WScript.ScriptFullName, "Start-LegalLens-Background.vbs", "Start-LegalLens.bat") & """", 7
' 7 = minimized window, not focused
