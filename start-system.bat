@echo off
echo 🚀 Iniciando Sistema Labora
echo =========================

echo.
echo 📋 PASO 1: Iniciando nodo Hardhat...
start "Hardhat Node" cmd /k "npx hardhat node"

echo.
echo ⏳ Esperando que el nodo se inicie...
timeout /t 5

echo.
echo 📋 PASO 2: Desplegando contratos...
npx hardhat run scripts/deploy.js --network localhost

echo.
echo 📋 PASO 3: Iniciando frontend...
cd frontend
start "React Frontend" cmd /k "npm start"

echo.
echo 🎉 ¡Sistema Labora iniciado!
echo ===========================
echo.
echo 🌐 Frontend: http://localhost:3000
echo 🔗 Hardhat: http://127.0.0.1:8545
echo.
echo 🦊 MetaMask Configuration:
echo - Network: Hardhat Local
echo - RPC: http://127.0.0.1:8545  
echo - Chain ID: 31337
echo.
pause
