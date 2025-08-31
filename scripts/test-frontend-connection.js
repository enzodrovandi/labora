const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 Probando conexión del frontend...");
  
  // Direcciones actuales
  const MARKET_FACTORY_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const TUSDC_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
  
  try {
    // 1. Crear provider directo
    const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
    console.log("✅ Provider creado");
    
    // 2. Verificar conexión
    const blockNumber = await provider.getBlockNumber();
    console.log(`✅ Bloque actual: ${blockNumber}`);
    
    // 3. Probar MarketFactory
    const MarketFactory = await ethers.getContractFactory("MarketFactory");
    const marketFactory = MarketFactory.attach(MARKET_FACTORY_ADDRESS);
    
    const marketCount = await marketFactory.marketCount();
    console.log(`✅ MarketFactory - Mercados: ${marketCount}`);
    
    // 4. Probar TestToken
    const TestERC20 = await ethers.getContractFactory("TestERC20");
    const testToken = TestERC20.attach(TUSDC_ADDRESS);
    
    const tokenName = await testToken.name();
    const tokenSymbol = await testToken.symbol();
    console.log(`✅ Token: ${tokenName} (${tokenSymbol})`);
    
    // 5. Probar balance de una cuenta
    const testAccount = "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc";
    const balance = await testToken.balanceOf(testAccount);
    console.log(`✅ Balance de ${testAccount}: ${ethers.formatUnits(balance, 6)} TUSDC`);
    
    // 6. Probar obtener información de mercado
    if (marketCount > 0) {
      const marketInfo = await marketFactory.getMarketInfo(0);
      console.log(`✅ Mercado 0: ${marketInfo.description.substring(0, 50)}...`);
    }
    
    console.log("\n🎉 ¡Todas las pruebas pasaron!");
    console.log("📋 El problema está en MetaMask, no en el backend");
    
  } catch (error) {
    console.error("❌ Error en las pruebas:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

