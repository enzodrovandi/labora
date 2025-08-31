@echo off
echo 🚀 Iniciando sistema completo de Labora...

echo.
echo 🔄 Terminando procesos existentes...
taskkill /f /im node.exe 2>nul

echo.
echo ⚡ Iniciando Hardhat node...
start "Hardhat Node" /min cmd /c "npx hardhat node"

echo.
echo ⏳ Esperando que Hardhat se inicialice...
timeout /t 8 /nobreak >nul

echo.
echo 📦 Desplegando contratos...
node scripts/simple-deploy.js

echo.
echo 🌐 Iniciando frontend...
cd frontend
start "Frontend" /min cmd /c "npm run dev"
cd ..

echo.
echo 🎉 Sistema iniciado!
echo ✅ Hardhat Node: http://127.0.0.1:8545
echo ✅ Frontend: http://localhost:3000
echo.
echo 📝 Revisar las direcciones de contratos en la salida anterior
echo    y usar la cuenta: 0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65
echo    (Miguel Crypto con 25,000 TUSDC)
echo.
pause
