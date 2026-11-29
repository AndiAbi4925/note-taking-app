param(
  [Parameter(Position = 0)]
  [string]$Command = "permissions",
  [Parameter(Position = 1)]
  [string]$Payload = ""
)

$ErrorActionPreference = "Stop"

Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

$Win32Code = @"
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;

public static class NomeWin32 {
    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

    [DllImport("kernel32.dll", SetLastError = true)]
    public static extern IntPtr OpenProcess(uint dwDesiredAccess, bool bInheritHandle, uint dwProcessId);

    [DllImport("kernel32.dll", SetLastError = true)]
    public static extern bool CloseHandle(IntPtr hObject);

    [DllImport("advapi32.dll", SetLastError = true)]
    public static extern bool OpenProcessToken(IntPtr ProcessHandle, uint DesiredAccess, out IntPtr TokenHandle);

    [DllImport("advapi32.dll", SetLastError = true)]
    public static extern bool GetTokenInformation(IntPtr TokenHandle, int TokenInformationClass, IntPtr TokenInformation, int TokenInformationLength, out int ReturnLength);

    [StructLayout(LayoutKind.Sequential)]
    public struct INPUT {
        public uint type;
        public InputUnion U;
    }

    [StructLayout(LayoutKind.Explicit)]
    public struct InputUnion {
        [FieldOffset(0)] public KEYBDINPUT ki;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct KEYBDINPUT {
        public ushort wVk;
        public ushort wScan;
        public uint dwFlags;
        public uint time;
        public IntPtr dwExtraInfo;
    }

    [DllImport("user32.dll", SetLastError = true)]
    public static extern uint SendInput(uint nInputs, INPUT[] pInputs, int cbSize);

    private const uint PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;
    private const uint TOKEN_QUERY = 0x0008;
    private const int TokenElevation = 20;
    private const uint INPUT_KEYBOARD = 1;
    private const uint KEYEVENTF_UNICODE = 0x0004;
    private const uint KEYEVENTF_KEYUP = 0x0002;

    // Detects whether target process is running elevated (Administrator / High Integrity -> UIPI block)
    public static bool IsProcessElevatedUipi(uint pid) {
        if (pid == 0) return false;
        IntPtr hProc = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
        if (hProc == IntPtr.Zero) {
            // Access denied opening target process from Medium integrity indicates Higher integrity (UIPI)
            return true;
        }
        try {
            IntPtr hToken;
            if (!OpenProcessToken(hProc, TOKEN_QUERY, out hToken)) {
                return true;
            }
            try {
                int size = Marshal.SizeOf(typeof(int));
                IntPtr ptr = Marshal.AllocHGlobal(size);
                try {
                    int retLen;
                    if (GetTokenInformation(hToken, TokenElevation, ptr, size, out retLen)) {
                        return Marshal.ReadInt32(ptr) != 0;
                    }
                    return false;
                } finally {
                    Marshal.FreeHGlobal(ptr);
                }
            } finally {
                CloseHandle(hToken);
            }
        } finally {
            CloseHandle(hProc);
        }
    }

    // Plain Unicode text delivery via SendInput; explicitly strips CR/LF so VK_RETURN is NEVER synthesized
    public static int SendPlainUnicodeText(string text) {
        string safe = text.Replace("\r", " ").Replace("\n", " ");
        var list = new System.Collections.Generic.List<INPUT>();
        foreach (char ch in safe) {
            list.Add(new INPUT {
                type = INPUT_KEYBOARD,
                U = new InputUnion { ki = new KEYBDINPUT { wVk = 0, wScan = (ushort)ch, dwFlags = KEYEVENTF_UNICODE } }
            });
            list.Add(new INPUT {
                type = INPUT_KEYBOARD,
                U = new InputUnion { ki = new KEYBDINPUT { wVk = 0, wScan = (ushort)ch, dwFlags = KEYEVENTF_UNICODE | KEYEVENTF_KEYUP } }
            });
        }
        if (list.Count == 0) return 0;
        var arr = list.ToArray();
        return (int)SendInput((uint)arr.Length, arr, Marshal.SizeOf(typeof(INPUT)));
    }
}
"@

Add-Type -TypeDefinition $Win32Code -Language CSharp

if ($Command -eq "permissions") {
  @{
    microphone = "unknown"
    accessibility = "not_applicable"
    platform = "win32"
  } | ConvertTo-Json -Compress
  exit 0
}

if ($Command -eq "snapshot") {
  $hwnd = [NomeWin32]::GetForegroundWindow()
  [uint32]$pidOut = 0
  [void][NomeWin32]::GetWindowThreadProcessId($hwnd, [ref]$pidOut)
  $procName = "Unknown"
  try { $procName = (Get-Process -Id $pidOut -ErrorAction Stop).ProcessName } catch {}
  $isElevated = [NomeWin32]::IsProcessElevatedUipi($pidOut)

  $isPassword = $false
  $isEditable = $false
  $role = "Unknown"
  $elemId = "window-root"
  try {
    $focused = [System.Windows.Automation.AutomationElement]::FocusedElement
    if ($null -ne $focused) {
      $isPassword = [bool]$focused.Current.IsPassword
      $role = [string]$focused.Current.ControlType.ProgrammaticName
      $elemId = if ($focused.Current.AutomationId) { [string]$focused.Current.AutomationId } else { $role }
      $isEditable = ($role -match "Edit|Document") -and (-not $isPassword)
    }
  } catch {}

  $terminalSet = @("powershell", "pwsh", "cmd", "windowsterminal", "wt")
  $isTerminal = $terminalSet -contains $procName.ToLowerInvariant()

  @{
    platform = "win32"
    pid = [int]$pidOut
    appName = $procName
    bundleOrExeId = "$($procName.ToLowerInvariant()).exe"
    windowId = "hwnd-$($hwnd.ToInt64())"
    elementRole = $role
    elementIdentifier = $elemId
    selectionHash = "uia-$elemId"
    isSecureField = $isPassword
    isTerminalApp = $isTerminal
    isElevatedUipi = $isElevated
    isTextEditable = $isEditable
    capturedAtMs = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  } | ConvertTo-Json -Compress
  exit 0
}

if ($Command -eq "insert-text") {
  $hwnd = [NomeWin32]::GetForegroundWindow()
  [uint32]$pidOut = 0
  [void][NomeWin32]::GetWindowThreadProcessId($hwnd, [ref]$pidOut)
  if ([NomeWin32]::IsProcessElevatedUipi($pidOut)) {
    @{ status = "failed"; detail = "Target window runs as Administrator (UIPI). Fail-closed to Result Card." } | ConvertTo-Json -Compress
    exit 0
  }
  $bytes = [System.Convert]::FromBase64String($Payload)
  $text = [System.Text.Encoding]::UTF8.GetString($bytes)
  $sent = [NomeWin32]::SendPlainUnicodeText($text)
  if ($sent -gt 0) {
    @{ status = "inserted"; detail = "Inserted plain Unicode text via SendInput (0 VK_RETURN events)." } | ConvertTo-Json -Compress
  } else {
    @{ status = "failed"; detail = "SendInput returned 0 events (blocked by UIPI or target)." } | ConvertTo-Json -Compress
  }
  exit 0
}
