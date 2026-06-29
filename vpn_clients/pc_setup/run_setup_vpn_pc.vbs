Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("Shell.Application")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
shell.ShellExecute dir & "\setup_vpn_pc.bat", "", dir, "runas", 1
