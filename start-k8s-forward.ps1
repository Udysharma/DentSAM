# start-k8s-forward.ps1
# Run this from the DentSAM root folder:  .\start-k8s-forward.ps1

Write-Host "Starting port-forwards for frontend, backend, and AI..." -ForegroundColor Cyan

Start-Job -Name "frontend-forward" -ScriptBlock {
    kubectl port-forward svc/frontend 4000:4000 -n dentsam
} | Out-Null

Start-Job -Name "backend-forward" -ScriptBlock {
    kubectl port-forward svc/backend 4001:4001 -n dentsam
} | Out-Null

Start-Job -Name "ai-forward" -ScriptBlock {
    kubectl port-forward svc/ai 4002:4002 -n dentsam
} | Out-Null

Start-Sleep -Seconds 3

Write-Host ""
Write-Host "Done! Services should now be available at:" -ForegroundColor Green
Write-Host "  Frontend: http://localhost:4000"
Write-Host "  Backend:  http://localhost:4001"
Write-Host "  AI:       http://localhost:4002"
Write-Host ""
Write-Host "To stop them later, run:  .\stop-k8s-forward.ps1"
Write-Host "To see their logs, run:   Receive-Job -Name frontend-forward  (or backend-forward, ai-forward)"