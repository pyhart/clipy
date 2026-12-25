# Starts and keeps the Clipy server and its Cloudflare tunnel running on the PC.
# Registered as a Task Scheduler task that runs at startup. Reads settings from .env.
$ErrorActionPreference = 'SilentlyContinue'
$dir = 'C:\Users\a\clipy'
Set-Location $dir
New-Item -ItemType Directory -Force "$dir\data" | Out-Null

# Load .env into this process so the server and the tunnel helper both see it.
if (Test-Path "$dir\.env") {
  Get-Content "$dir\.env" | ForEach-Object {
    if ($_ -match '^\s*([^#=]+?)\s*=\s*(.*)$') {
      [Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), 'Process')
    }
  }
}
if (-not $env:PORT) { $env:PORT = '4010' }

# Tunnel helper: owns cloudflared, saves the address, reports it to the Pages site.
Start-Process 'node' -ArgumentList 'scripts\tunnel.cjs' -WorkingDirectory $dir -WindowStyle Hidden

# Server: restart it if it ever stops.
while ($true) {
  $app = Start-Process 'node' -ArgumentList 'server/index.js' -WorkingDirectory $dir `
    -RedirectStandardError "$dir\data\clipy.err.log" -RedirectStandardOutput "$dir\data\clipy.out.log" `
    -PassThru -WindowStyle Hidden
  Wait-Process -Id $app.Id
  Start-Sleep -Seconds 10
}
