const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("🧪 Probando nuevo AMM con pools pequeños...");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // Encontrar el mercado activo
    const marketCount = await marketFactory.marketCount();
    let activeMarket = null;
    
    for (let i = 0; i < marketCount; i++) {
      const marketInfo = await marketFactory.getMarketInfo(i);
      const taskMarket = TaskMarket.attach(marketInfo.marketAddress);
      const state = await taskMarket.currentState();
      
      if (state == 1) { // En Progreso
        activeMarket = {
          address: marketInfo.marketAddress,
          contract: taskMarket
        };
        break;
      }
    }
    
    if (!activeMarket) {
      console.log("❌ No hay mercados activos");
      return;
    }
    
    console.log(`📊 Mercado activo: ${activeMarket.address}`);
    
    // Ver precios iniciales
    let successPrice = await activeMarket.contract.getSuccessPrice();
    let failurePrice = await activeMarket.contract.getFailurePrice();
    let successPool = await activeMarket.contract.successPool();
    let failurePool = await activeMarket.contract.failurePool();
    
    console.log("\n📈 ESTADO INICIAL:");
    console.log(`   Pool SUCCESS: ${ethers.formatUnits(successPool, 6)} TUSDC`);
    console.log(`   Pool FAILURE: ${ethers.formatUnits(failurePool, 6)} TUSDC`);
    console.log(`   Precio SUCCESS: ${successPrice}%`);
    console.log(`   Precio FAILURE: ${failurePrice}%`);
    
    // Hacer una compra grande de SUCCESS
    const buyAmount = ethers.parseUnits("200", 6); // 200 TUSDC
    console.log(`\n💰 Comprando 200 TUSDC de tokens SUCCESS...`);
    
    // Aprobar y comprar
    let tx = await testToken.connect(trader1).approve(activeMarket.address, buyAmount);
    await tx.wait();
    
    tx = await activeMarket.contract.connect(trader1).buySuccess(buyAmount);
    await tx.wait();
    
    // Ver precios después de la compra
    successPrice = await activeMarket.contract.getSuccessPrice();
    failurePrice = await activeMarket.contract.getFailurePrice();
    successPool = await activeMarket.contract.successPool();
    failurePool = await activeMarket.contract.failurePool();
    
    console.log("\n📈 DESPUÉS DE COMPRAR SUCCESS:");
    console.log(`   Pool SUCCESS: ${ethers.formatUnits(successPool, 6)} TUSDC`);
    console.log(`   Pool FAILURE: ${ethers.formatUnits(failurePool, 6)} TUSDC`);
    console.log(`   Precio SUCCESS: ${successPrice}%`);
    console.log(`   Precio FAILURE: ${failurePrice}%`);
    
    // Calcular el cambio
    const priceChange = Number(successPrice) - 50;
    console.log(`\n🎯 CAMBIO EN PRECIO: +${priceChange}% SUCCESS`);
    
    if (priceChange > 5) {
      console.log("✅ ¡El AMM funciona correctamente! Los precios cambian significativamente");
    } else {
      console.log("⚠️ Los precios aún cambian poco. Podrían necesitar pools aún más pequeños");
    }
    
  } catch (error) {
    console.error("❌ Error probando AMM:", error);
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
