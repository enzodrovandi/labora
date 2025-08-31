const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 Verificando conexión del frontend...");
  
  // Direcciones actualizadas
  const MARKET_FACTORY_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const TUSDC_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
  
  try {
    // 1. Verificar que el provider funciona
    const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
    const blockNumber = await provider.getBlockNumber();
    console.log(`✅ Nodo Hardhat conectado - Bloque actual: ${blockNumber}`);
    
    // 2. Verificar que los contratos existen
    const MarketFactory = await ethers.getContractFactory("MarketFactory");
    const marketFactory = MarketFactory.attach(MARKET_FACTORY_ADDRESS);
    
    const marketCount = await marketFactory.marketCount();
    console.log(`✅ MarketFactory conectado - Mercados creados: ${marketCount}`);
    
    // 3. Verificar token TUSDC
    const TestERC20 = await ethers.getContractFactory("TestERC20");
    const tusdc = TestERC20.attach(TUSDC_ADDRESS);
    
    const tokenName = await tusdc.name();
    const tokenSymbol = await tusdc.symbol();
    console.log(`✅ Token conectado - ${tokenName} (${tokenSymbol})`);
    
    // 4. Verificar balances de cuentas de prueba
    const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
    
    console.log("\n💰 Verificando balances de cuentas de prueba:");
    console.log(`- Deployer (${deployer.address}): ${ethers.formatUnits(await tusdc.balanceOf(deployer.address), 6)} TUSDC`);
    console.log(`- Client (${client.address}): ${ethers.formatUnits(await tusdc.balanceOf(client.address), 6)} TUSDC`);
    console.log(`- Freelancer (${freelancer.address}): ${ethers.formatUnits(await tusdc.balanceOf(freelancer.address), 6)} TUSDC`);
    console.log(`- Resolver (${resolver.address}): ${ethers.formatUnits(await tusdc.balanceOf(resolver.address), 6)} TUSDC`);
    console.log(`- Trader1 (${trader1.address}): ${ethers.formatUnits(await tusdc.balanceOf(trader1.address), 6)} TUSDC`);
    
    // 5. Verificar que hay mercados disponibles
    if (marketCount > 0) {
      console.log("\n📊 Mercados disponibles:");
      for (let i = 0; i < marketCount; i++) {
        const marketInfo = await marketFactory.getMarketInfo(i);
        console.log(`- Mercado ${i}: ${marketInfo.description.substring(0, 50)}...`);
      }
    }
    
    console.log("\n🎉 ¡Conexión verificada exitosamente!");
    console.log("📋 Configuración para MetaMask:");
    console.log("Red: Hardhat Local");
    console.log("RPC URL: http://127.0.0.1:8545");
    console.log("Chain ID: 31337");
    console.log("Símbolo: ETH");
    
  } catch (error) {
    console.error("❌ Error verificando conexión:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  }); 