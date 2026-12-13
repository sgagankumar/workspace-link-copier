<#
  Dev-only: fits raw screenshots to the Chrome Web Store size (1280x800 by default), as 24-bit
  PNGs with no alpha channel (the store rejects transparent screenshots). Each image is scaled
  down to fit, never up unless -Upscale is given, centred, and padded with -Background.
  Windows PowerShell 5.1+ (System.Drawing; no Python packages, Node or npm needed).

  Usage:
    powershell -ExecutionPolicy Bypass -File scripts\fit-screenshots.ps1 raw\gmail.png raw\sheets.png
    powershell -ExecutionPolicy Bypass -File scripts\fit-screenshots.ps1 -OutDir store raw\*.png
    ... -Background '#202124'      (pad colour; default white)
    ... -Width 640 -Height 400     (the store's other accepted size)

  Output: <OutDir>\<name>-1280x800.png (OutDir defaults to store\screenshots-raw-fitted).
#>
[CmdletBinding(PositionalBinding = $false)]
param(
  [Parameter(Mandatory = $true, ValueFromRemainingArguments = $true)][string[]]$Images,
  [string]$OutDir = (Join-Path (Split-Path -Parent $PSScriptRoot) 'store\screenshots-raw-fitted'),
  [int]$Width = 1280,
  [int]$Height = 800,
  [string]$Background = '#ffffff',
  [switch]$Upscale
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$files = foreach ($pattern in $Images) { Get-ChildItem -Path $pattern -File }
if (-not $files) { throw "No images matched: $($Images -join ', ')" }
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$bg = [System.Drawing.ColorTranslator]::FromHtml($Background)

foreach ($file in $files) {
  $src = [System.Drawing.Image]::FromFile($file.FullName)
  $dst = New-Object System.Drawing.Bitmap $Width, $Height, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($dst)
  try {
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.Clear($bg)

    $scale = [Math]::Min($Width / $src.Width, $Height / $src.Height)
    if (-not $Upscale) { $scale = [Math]::Min($scale, 1.0) }
    $w = [int][Math]::Round($src.Width * $scale)
    $h = [int][Math]::Round($src.Height * $scale)
    $x = [int](($Width - $w) / 2)
    $y = [int](($Height - $h) / 2)
    $g.DrawImage($src, (New-Object System.Drawing.Rectangle $x, $y, $w, $h))

    $out = Join-Path $OutDir ("{0}-{1}x{2}.png" -f $file.BaseName, $Width, $Height)
    $dst.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
    Write-Output ("{0}  {1}x{2} -> {3}x{4} (scale {5:N2})" -f $out, $src.Width, $src.Height, $Width, $Height, $scale)
  } finally {
    $g.Dispose(); $dst.Dispose(); $src.Dispose()
  }
}
