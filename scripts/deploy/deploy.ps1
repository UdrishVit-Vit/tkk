#Requires -Version 7.3
[CmdletBinding(DefaultParameterSetName = 'Verify')]
param(
    [Parameter(Mandatory)]
    [string]$Revision,

    [Parameter(Mandatory)]
    [string]$Sha256,

    [Parameter(Mandatory)]
    [string]$Artifact,

    [Parameter(Mandatory)]
    [string]$KnownHosts,

    [Parameter(ParameterSetName = 'Activate', Mandatory)]
    [switch]$Activate,

    [Parameter(ParameterSetName = 'Verify')]
    [switch]$VerifyOnly
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$PSNativeCommandArgumentPassing = 'Standard'
$PSNativeCommandUseErrorActionPreference = $false

function Invoke-CheckedNative {
    param(
        [string]$Executable,
        [string[]]$Arguments,
        [string]$Operation
    )

    & $Executable @Arguments
    $commandExit = $LASTEXITCODE
    if ($commandExit -ne 0) {
        throw "$Operation failed with exit code $commandExit."
    }
}

$file = Get-Item -LiteralPath $Artifact
$trusted = Get-Item -LiteralPath $KnownHosts
if ($file -isnot [IO.FileInfo] -or $file.Name -cnotmatch '\A[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}\.tar\.gz\z' -or
    $file.Length -lt 1 -or $file.Length -gt 1GB) {
    throw 'Expected a nonempty .tar.gz artifact within the server size limit and with a safe filename.'
}
if ($trusted -isnot [IO.FileInfo] -or $trusted.Length -eq 0 -or $trusted.FullName -match '[\r\n"]') {
    throw 'Expected a nonempty, independently verified SSH known_hosts file.'
}
if ($Revision -cnotmatch '\A[0-9a-f]{40}\z' -or $Sha256 -cnotmatch '\A[0-9a-f]{64}\z') {
    throw 'Provide lowercase commit SHA and SHA256 values from a trusted channel.'
}
if ((Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Sha256) {
    throw 'Local artifact SHA256 mismatch.'
}

$ssh = (Get-Command ssh.exe -CommandType Application).Source
$scp = (Get-Command scp.exe -CommandType Application).Source
$trustedPath = $trusted.FullName.Replace('\', '/')
$options = @(
    '-F', 'none',
    '-o', 'StrictHostKeyChecking=yes',
    '-o', ('UserKnownHostsFile="' + $trustedPath + '"'),
    '-o', 'GlobalKnownHostsFile=none',
    '-o', 'UpdateHostKeys=no',
    '-o', 'BatchMode=yes',
    '-o', 'ConnectTimeout=10',
    '-o', 'ServerAliveInterval=15',
    '-o', 'ServerAliveCountMax=3'
)
$target = 'root@159.194.232.77'
$transfer = [Guid]::NewGuid().ToString('N')
$remoteDir = "/srv/tkk/incoming/$transfer"
$remoteArtifact = "$transfer/$($file.Name)"
$mode = if ($Activate) { '--activate' } else { '--verify-only' }
$scpTarget = '{0}:{1}/' -f $target, $remoteDir

# Check the staging profile before creating an incoming directory.
Invoke-CheckedNative $ssh ($options + @($target, '/usr/local/sbin/tkk releases >/dev/null')) 'SSH staging check'
$created = $false
try {
    Invoke-CheckedNative $ssh ($options + @($target, "umask 077 && mkdir -- '$remoteDir'")) 'Creating incoming directory'
    $created = $true
    Push-Location -LiteralPath $file.DirectoryName
    try {
        Invoke-CheckedNative $scp ($options + @('--', "./$($file.Name)", $scpTarget)) 'SCP artifact transfer'
    } finally {
        Pop-Location
    }
    $command = "/usr/local/sbin/tkk deploy --artifact '$remoteArtifact' --sha256 '$Sha256' --revision '$Revision' $mode"
    Invoke-CheckedNative $ssh ($options + @($target, $command)) 'Remote release check or deployment'
} finally {
    if ($created) {
        try {
            Invoke-CheckedNative $ssh ($options + @($target, "rm -f -- '$remoteDir/$($file.Name)' && rmdir -- '$remoteDir'")) 'Cleaning incoming transfer'
        } catch {
            Write-Warning "Incoming cleanup failed for transfer $transfer."
        }
    }
}
