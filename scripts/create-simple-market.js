const { ethers } = require("hardhat");

// Direcciones del último despliegue
const ADDRESSES = {
  MarketFactory: "0xE6E340D132b5f46d1e472DebcD681B2aBc16e57E",
  TestToken: "0x84eA74d481Ee0A5332c457a4d796187F6Ba67fEB"
};

async function main() {
  console.log("🏗️ Creando un mercado simple para testing");
  console.log("=========================================");
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("📋 Usando cuentas:");
  console.log(`👤 Cliente: ${client.address}`);
  console.log(`👤 Resolver: ${resolver.address}`);
  
  try {
    // Conectar a contratos
    const marketFactory = await ethers.getContractAt("MarketFactory", ADDRESSES.MarketFactory);
    const testToken = await ethers.getContractAt("TestERC20", ADDRESSES.TestToken);
    
    console.log("\n⚙️ Configurando resolver...");
    // Aprobar resolver
    await marketFactory.setResolverApproval(resolver.address, true);
    console.log("✅ Resolver aprobado");
    
    console.log("\n💰 Verificando balance del cliente...");
    const clientBalance = await testToken.balanceOf(client.address);
    console.log(`💰 Cliente tiene: ${ethers.formatUnits(clientBalance, 6)} TUSDC`);
    
    console.log("\n📦 Creando mercado...");
    const rewardAmount = ethers.parseUnits("1000", 6); // 1000 TUSDC
    
    const createTx = await marketFactory.connect(client).createMarket(
      "🧪 Desarrollo de Portfolio Web3",
      "Sistema completo de portfolio para trading de mercados de predicción",
      "Frontend funcional + contratos desplegados + documentación",
      resolver.address,
      ADDRESSES.TestToken,
      rewardAmount
    );
    
    console.log("⏳ Esperando confirmación...");
    await createTx.wait();
    console.log("✅ Mercado creado exitosamente");
    
    // Obtener información del mercado
    const marketCount = await marketFactory.marketCount();
    const marketId = marketCount - 1n;
    const marketInfo = await marketFactory.getMarketInfo(marketId);
    
    console.log("\n📊 Información del mercado:");
    console.log(`🆔 Market ID: ${marketId.toString()}`);
    console.log(`🏠 Address: ${marketInfo.marketAddress}`);
    console.log(`💰 Reward: ${ethers.formatUnits(marketInfo.rewardAmount, 6)} TUSDC`);
    
    console.log("\n💰 Fondeando el mercado...");
    // Aprobar tokens para el mercado
    await testToken.connect(client).approve(marketInfo.marketAddress, rewardAmount);
    
    // Fondear el mercado
    const taskMarket = await ethers.getContractAt("TaskMarket", marketInfo.marketAddress);
    await taskMarket.connect(client).fundMarket();
    console.log("✅ Mercado fondeado");
    
    console.log("\n🚀 ¡MERCADO LISTO PARA TRADING!");
    console.log("==============================");
    console.log(`📋 Market ID: ${marketId.toString()}`);
    console.log(`🏠 Market Address: ${marketInfo.marketAddress}`);
    console.log(`🎯 Usar traders para comprar tokens SUCCESS/FAILURE`);
    console.log(`👤 Miguel Crypto: ${trader1.address}`);
    console.log(`👤 Sofia Markets: ${trader2.address}`);
    
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = main;
