param([Parameter(Mandatory=$true)][string]$OutputDir)
$ErrorActionPreference='Stop'
New-Item -Type Directory -Force $OutputDir | Out-Null
$voice=New-Object -ComObject SAPI.SpVoice
$voice.Voice=$voice.GetVoices('Language=412').Item(0)
$voice.Rate=2
$data=Get-Content -Raw -Encoding utf8 "$PSScriptRoot/final-scenes.json" | ConvertFrom-Json
foreach($kind in 'process','trailer'){
 $n=0
 foreach($scene in $data.$kind){
  $stream=New-Object -ComObject SAPI.SpFileStream
  $stream.Open((Join-Path (Resolve-Path $OutputDir) "$kind-$n.wav"),3,$false)
  $voice.AudioOutputStream=$stream
  [void]$voice.Speak([string]$scene[4])
  $stream.Close()
  $n++
 }
}
