const { ethers } = require("hardhat");

// Direcciones de los contratos redespliegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("🧪 TEST BÁSICO DEL NUEVO AMM");
  console.log("============================");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  console.log("👥 Participantes:");
  console.log(`- Cliente: ${client.address}`);
  console.log(`- Trader1: ${trader1.address}`);

  // Conectar a contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  // 1. Dar tokens
  console.log("\n💰 Distribuyendo tokens...");
  const amount = ethers.parseUnits("10000", 6);
  await testToken.mint(client.address, amount);
  await testToken.mint(trader1.address, amount);
  console.log("✅ Tokens distribuidos");

  // 2. Aprobar resolver primero
  console.log("\n⚙️ Aprobando resolver...");
  await marketFactory.setResolverApproval(resolver.address, true);
  console.log("✅ Resolver aprobado");

  // 3. Crear mercado simple
  console.log("\n📦 Creando mercado...");
  const rewardAmount = ethers.parseUnits("1000", 6);
  
  try {
    const tx = await marketFactory.connect(client).createMarket(
      "Test AMM Market",
      "Simple test requirements",
      "Simple deliverables",
      resolver.address,
      ADDRESSES.TestToken,
      rewardAmount
    );
    
    const receipt = await tx.wait();
    const marketCreatedEvent = receipt.logs.find(
      log => log.fragment && log.fragment.name === "MarketCreated"
    );
    
    const marketAddress = marketCreatedEvent.args[1];
    console.log(`✅ Mercado creado: ${marketAddress}`);

    // 4. Financiar mercado
    console.log("\n💸 Financiando mercado...");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    await testToken.connect(client).approve(marketAddress, rewardAmount);
    await taskMarket.connect(client).fundMarket();
    console.log("✅ Mercado financiado");

    // 5. Freelancer acepta
    console.log("\n👷 Freelancer acepta...");
    await taskMarket.connect(freelancer).acceptTask();
    console.log("✅ Tarea aceptada");

    // 6. Ver estado inicial
    console.log("\n📊 Estado inicial del AMM:");
    const initialStats = await taskMarket.getMarketStats();
    console.log(`💧 Liquidez total: ${ethers.formatUnits(initialStats.totalVolume, 6)} TUSDC`);
    
    const initialSuccessPrice = await taskMarket.getSuccessPrice();
    console.log(`📈 Precio SUCCESS: ${initialSuccessPrice}%`);

    // 7. Trading simple
    console.log("\n💸 Trader1 compra SUCCESS...");
    const investment = ethers.parseUnits("1000", 6); // 1,000 TUSDC
    
    await testToken.connect(trader1).approve(marketAddress, investment);
    await taskMarket.connect(trader1).buySuccess(investment);
    
    const position = await taskMarket.getUserPosition(trader1.address);
    console.log(`✅ Inversión: ${ethers.formatUnits(investment, 6)} TUSDC`);
    console.log(`🎫 Shares obtenidas: ${ethers.formatEther(position.successShares)}`);
    console.log(`💰 Ganancias potenciales: ${ethers.formatUnits(position.potentialSuccessWinnings, 6)} TUSDC`);

    // 8. Resolver como exitoso
    console.log("\n⚖️ Resolviendo como exitoso...");
    await taskMarket.connect(freelancer).submitWork("test-work");
    await taskMarket.connect(resolver).resolveMarket(true);
    console.log("✅ Mercado resuelto como EXITOSO");

    // 9. Reclamar ganancias
    console.log("\n💰 Reclamando ganancias...");
    const balanceBefore = await testToken.balanceOf(trader1.address);
    
    await taskMarket.connect(trader1).redeemWinnings();
    
    const balanceAfter = await testToken.balanceOf(trader1.address);
    const winnings = balanceAfter - balanceBefore;
    
    console.log(`💳 Balance antes: ${ethers.formatUnits(balanceBefore, 6)} TUSDC`);
    console.log(`💳 Balance después: ${ethers.formatUnits(balanceAfter, 6)} TUSDC`);
    console.log(`🎉 GANANCIAS: ${ethers.formatUnits(winnings, 6)} TUSDC`);

    // 10. Análisis
    console.log("\n📈 ANÁLISIS DEL NUEVO AMM:");
    console.log("==========================");
    console.log(`💰 Inversión: ${ethers.formatUnits(investment, 6)} TUSDC`);
    console.log(`🏆 Ganancias: ${ethers.formatUnits(winnings, 6)} TUSDC`);
    console.log(`📊 ROI: ${((Number(ethers.formatUnits(winnings, 6)) / Number(ethers.formatUnits(investment, 6))) * 100).toFixed(2)}%`);
    
    if (winnings > investment) {
      console.log("✅ ¡ALGORITMO AMM FUNCIONA! Ganancias > Inversión");
    } else {
      console.log("❌ Problema: Ganancias <= Inversión");
    }

    return {
      investment: ethers.formatUnits(investment, 6),
      winnings: ethers.formatUnits(winnings, 6),
      marketAddress: marketAddress
    };

  } catch (error) {
    console.error("❌ Error en el test:", error.message);
    throw error;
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
