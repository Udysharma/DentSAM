# stop-k8s-forward.ps1
# Run this from the DentSAM root folder:  .\stop-k8s-forward.ps1

Write-Host "Stopping port-forward jobs..." -ForegroundColor Cyan

Get-Job -Name "frontend-forward","backend-forward","ai-forward" -ErrorAction SilentlyContinue | Stop-Job
Get-Job -Name "frontend-forward","backend-forward","ai-forward" -ErrorAction SilentlyContinue | Remove-Job

Write-Host "Stopped." -ForegroundColor Green