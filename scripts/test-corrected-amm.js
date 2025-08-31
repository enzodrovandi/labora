const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 Probando AMM corregido...");
  
  // Direcciones actualizadas
  const MARKET_FACTORY_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
  const TUSDC_ADDRESS = "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9";
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("👥 Cuentas de prueba:");
  console.log("- Deployer:", deployer.address);
  console.log("- Client:", client.address);
  console.log("- Freelancer:", freelancer.address);
  console.log("- Resolver:", resolver.address);
  console.log("- Trader 1:", trader1.address);
  console.log("- Trader 2:", trader2.address);
  
  // Conectar a contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const marketFactory = MarketFactory.attach(MARKET_FACTORY_ADDRESS);
  
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const tusdc = TestERC20.attach(TUSDC_ADDRESS);
  
  try {
    // 1. Crear un nuevo mercado
    console.log("\n📦 Creando mercado de prueba...");
    const rewardAmount = ethers.parseUnits("1000", 6); // 1000 TUSDC
    
    const createTx = await marketFactory.createMarket(
      "🧪 TEST AMM CORREGIDO - Proyecto de prueba",
      "Desarrollar una aplicación web simple",
      "Aplicación web funcional con frontend y backend",
      resolver.address,
      TUSDC_ADDRESS,
      rewardAmount
    );
    
    const createReceipt = await createTx.wait();
    const marketCreatedEvent = createReceipt.logs.find(log => 
      log.fragment && log.fragment.name === 'MarketCreated'
    );
    
    if (!marketCreatedEvent) {
      throw new Error("No se encontró el evento MarketCreated");
    }
    
    const marketAddress = marketCreatedEvent.args.marketAddress;
    console.log("✅ Mercado creado en:", marketAddress);
    
    // 2. Conectar al mercado
    const TaskMarket = await ethers.getContractFactory("TaskMarket");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    // 2.5. Verificar balance del deployer y mint tokens si es necesario
    const deployerBalance = await tusdc.balanceOf(deployer.address);
    console.log(`💰 Balance del deployer: ${ethers.formatUnits(deployerBalance, 6)} TUSDC`);
    
    if (deployerBalance < rewardAmount) {
      console.log("💸 Minting tokens adicionales para el deployer...");
      const additionalAmount = rewardAmount - deployerBalance + ethers.parseUnits("1000", 6); // Extra para trading
      const mintTx = await tusdc.mint(deployer.address, additionalAmount);
      await mintTx.wait();
      console.log(`✅ Minted ${ethers.formatUnits(additionalAmount, 6)} TUSDC adicionales`);
    }
    
    // 3. Client financia el mercado
    console.log("\n💰 Client financia el mercado...");
    
    // Aprobar tokens para el mercado
    const approveFundTx = await tusdc.connect(deployer).approve(marketAddress, rewardAmount);
    await approveFundTx.wait();
    console.log("✅ Tokens aprobados para financiamiento");
    
    const fundTx = await taskMarket.connect(deployer).fundMarket();
    await fundTx.wait();
    console.log("✅ Mercado financiado");
    
    // 3.5. Freelancer acepta la tarea
    console.log("\n👷 Freelancer acepta la tarea...");
    const acceptTx = await taskMarket.connect(freelancer).acceptTask();
    await acceptTx.wait();
    console.log("✅ Tarea aceptada por freelancer");
    
    // 4. Trader 1 compra tokens SUCCESS
    console.log("\n🎯 Trader 1 compra tokens SUCCESS...");
    const buyAmount1 = ethers.parseUnits("100", 6); // 100 TUSDC
    
    // Aprobar tokens
    const approveTx1 = await tusdc.connect(trader1).approve(marketAddress, buyAmount1);
    await approveTx1.wait();
    
    const buyTx1 = await taskMarket.connect(trader1).buySuccess(buyAmount1);
    await buyTx1.wait();
    console.log("✅ Trader 1 compró tokens SUCCESS");
    
    // 5. Trader 2 compra tokens FAILURE
    console.log("\n🎯 Trader 2 compra tokens FAILURE...");
    const buyAmount2 = ethers.parseUnits("200", 6); // 200 TUSDC
    
    // Aprobar tokens
    const approveTx2 = await tusdc.connect(trader2).approve(marketAddress, buyAmount2);
    await approveTx2.wait();
    
    const buyTx2 = await taskMarket.connect(trader2).buyFailure(buyAmount2);
    await buyTx2.wait();
    console.log("✅ Trader 2 compró tokens FAILURE");
    
    // 6. Verificar precios
    console.log("\n📊 Verificando precios de mercado...");
    const successPrice = await taskMarket.getSuccessPrice();
    const failurePrice = await taskMarket.getFailurePrice();
    
    console.log(`💰 Precio SUCCESS: ${successPrice}%`);
    console.log(`💰 Precio FAILURE: ${failurePrice}%`);
    
    // 7. Verificar posiciones
    console.log("\n👤 Verificando posiciones de usuarios...");
    const trader1Position = await taskMarket.getUserPosition(trader1.address);
    const trader2Position = await taskMarket.getUserPosition(trader2.address);
    
    console.log("📈 Trader 1 (SUCCESS):");
    console.log(`  - Shares: ${ethers.formatUnits(trader1Position.successShares, 18)}`);
    console.log(`  - Potencial SUCCESS: ${ethers.formatUnits(trader1Position.potentialSuccessWinnings, 6)} TUSDC`);
    console.log(`  - Potencial FAILURE: ${ethers.formatUnits(trader1Position.potentialFailureWinnings, 6)} TUSDC`);
    
    console.log("📉 Trader 2 (FAILURE):");
    console.log(`  - Shares: ${ethers.formatUnits(trader2Position.failureShares, 18)}`);
    console.log(`  - Potencial SUCCESS: ${ethers.formatUnits(trader2Position.potentialSuccessWinnings, 6)} TUSDC`);
    console.log(`  - Potencial FAILURE: ${ethers.formatUnits(trader2Position.potentialFailureWinnings, 6)} TUSDC`);
    
    // 8. Freelancer entrega el proyecto
    console.log("\n📝 Freelancer entrega el proyecto...");
    const submitTx = await taskMarket.connect(freelancer).submitWork("https://github.com/test/project");
    await submitTx.wait();
    console.log("✅ Proyecto entregado");
    
    // 9. Resolver aprueba el proyecto (SUCCESS)
    console.log("\n✅ Resolver aprueba el proyecto como exitoso...");
    const resolveTx = await taskMarket.connect(resolver).resolveMarket(true);
    await resolveTx.wait();
    console.log("✅ Mercado resuelto como EXITOSO");
    
    // 10. Trader 1 reclama ganancias (debería ganar)
    console.log("\n🎉 Trader 1 reclama ganancias...");
    
    // Verificar balance del contrato
    const contractBalance = await tusdc.balanceOf(marketAddress);
    console.log(`💰 Balance del contrato: ${ethers.formatUnits(contractBalance, 6)} TUSDC`);
    
    const redeemTx1 = await taskMarket.connect(trader1).redeemWinnings();
    await redeemTx1.wait();
    console.log("✅ Trader 1 reclamó ganancias exitosamente");
    
    // 11. Verificar balances finales
    console.log("\n💰 Verificando balances finales...");
    const trader1Balance = await tusdc.balanceOf(trader1.address);
    const trader2Balance = await tusdc.balanceOf(trader2.address);
    
    console.log(`💰 Trader 1 balance final: ${ethers.formatUnits(trader1Balance, 6)} TUSDC`);
    console.log(`💰 Trader 2 balance final: ${ethers.formatUnits(trader2Balance, 6)} TUSDC`);
    
    console.log("\n🎉 ¡Prueba del AMM corregido completada exitosamente!");
    
  } catch (error) {
    console.error("❌ Error en la prueba:", error);
    throw error;
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
