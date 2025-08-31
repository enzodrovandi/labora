@echo off
echo ========================================
echo    LABORA - SISTEMA DE INICIO RAPIDO
echo ========================================
echo.

echo [1/4] Iniciando nodo Hardhat...
start "Hardhat Node" cmd /k "npx hardhat node"

echo [2/4] Esperando 3 segundos para que el nodo inicie...
timeout /t 3 /nobreak > nul

echo [3/4] Desplegando contratos...
npx hardhat run scripts/deploy.js --network localhost

echo [4/4] Aprobando resolvers...
npx hardhat run scripts/approve-resolvers.js --network localhost

echo.
echo ========================================
echo    SISTEMA LISTO!
echo ========================================
echo.
echo Para iniciar el frontend:
echo 1. Abre una nueva terminal
echo 2. Navega a la carpeta frontend: cd frontend
echo 3. Ejecuta: npm run dev
echo 4. Abre: http://localhost:3000
echo.
echo Cuentas de prueba disponibles:
echo - Cliente: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8
echo - Freelancer: 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
echo - Resolver: 0x90F79bf6EB2c4f870365E785982E1f101E93b906
echo - Trader1: 0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65
echo - Trader2: 0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc
echo.
pause
