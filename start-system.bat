@echo off
echo 🚀 Iniciando Sistema Labora Completo
echo ===================================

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
echo 📋 PASO 3: Creando mercados de prueba...
npx hardhat run scripts/test-multi-trader-amm.js --network localhost

echo.
echo 📋 PASO 4: Iniciando frontend...
cd frontend
start "React Frontend" cmd /k "npm start"

echo.
echo 🎉 ¡Sistema Labora iniciado!
echo ===========================
echo.
echo 🌐 Frontend: http://localhost:3000
echo 🔗 Hardhat: http://127.0.0.1:8545
echo.
echo 🦊 Configura MetaMask:
echo - Red: Hardhat Local
echo - RPC: http://127.0.0.1:8545  
echo - Chain ID: 31337
echo.
echo 🔑 Cuentas de prueba con ganancias:
echo BigTrader: 0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a
echo SmallTrader: 0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba
echo.
pause
