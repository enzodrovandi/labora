const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados (actualizar después del despliegue)
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3", // MarketFactory desplegado
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"      // TestERC20 desplegado
};

async function main() {
  console.log("🔄 Script de interacción con contratos de Labora");
  
  const [deployer, client, freelancer, resolver] = await ethers.getSigners();
  console.log("Direcciones disponibles:");
  console.log("- Deployer:", deployer.address);
  console.log("- Client:", client.address);
  console.log("- Freelancer:", freelancer.address);
  console.log("- Resolver:", resolver.address);

  // Conectar a los contratos desplegados
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  if (!ADDRESSES.MarketFactory || !ADDRESSES.TestToken) {
    console.log("❌ Error: Actualiza las direcciones en ADDRESSES antes de ejecutar este script");
    return;
  }

  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // 1. Verificar configuración del factory
    console.log("\n📋 Verificando configuración del factory...");
    const marketCount = await marketFactory.marketCount();
    console.log("Número de mercados:", marketCount.toString());
    
    const isResolverApproved = await marketFactory.isResolverApproved(resolver.address);
    console.log("¿Resolver aprobado?", isResolverApproved);

    // 2. Aprobar resolver si no está aprobado
    if (!isResolverApproved) {
      console.log("\n⚙️ Aprobando resolver...");
      const tx = await marketFactory.setResolverApproval(resolver.address, true);
      await tx.wait();
      console.log("✅ Resolver aprobado");
    }

    // 3. Dar tokens de prueba al cliente
    console.log("\n💰 Distribuyendo tokens de prueba...");
    const tokenAmount = ethers.parseUnits("10000", 6); // 10,000 TUSDC
    let tx = await testToken.mint(client.address, tokenAmount);
    await tx.wait();
    console.log("✅ Tokens enviados al cliente:", ethers.formatUnits(tokenAmount, 6), "TUSDC");

    // 4. Crear un nuevo mercado
    console.log("\n📦 Creando nuevo mercado...");
    const rewardAmount = ethers.parseUnits("1000", 6); // 1,000 TUSDC
    
    tx = await marketFactory.connect(client).createMarket(
      "Desarrollar sistema de autenticación Web3",
      "1. Implementar login con MetaMask\n2. Gestión de sesiones\n3. Manejo de errores\n4. Documentación completa",
      "- Código fuente completo\n- Tests unitarios\n- Demo funcional\n- README con instrucciones",
      resolver.address,
      ADDRESSES.TestToken,
      rewardAmount
    );
    
    const receipt = await tx.wait();
    const marketCreatedEvent = receipt.logs.find(
      log => log.fragment && log.fragment.name === "MarketCreated"
    );
    
    let marketAddress;
    if (marketCreatedEvent) {
      marketAddress = marketCreatedEvent.args[1];
      console.log("✅ Mercado creado en:", marketAddress);
    }

    // 5. Financiar el mercado
    if (marketAddress) {
      console.log("\n💸 Financiando el mercado...");
      
      // Primero aprobar tokens
      const TaskMarket = await ethers.getContractFactory("TaskMarket");
      const taskMarket = TaskMarket.attach(marketAddress);
      
      tx = await testToken.connect(client).approve(marketAddress, rewardAmount);
      await tx.wait();
      console.log("✅ Tokens aprobados para el mercado");
      
      // Financiar el mercado
      tx = await taskMarket.connect(client).fundMarket();
      await tx.wait();
      console.log("✅ Mercado financiado");

      // 6. Simular aceptación por freelancer
      console.log("\n👷 Freelancer acepta la tarea...");
      tx = await taskMarket.connect(freelancer).acceptTask();
      await tx.wait();
      console.log("✅ Tarea aceptada por el freelancer");

      // 7. Simular trading en el mercado de predicción
      console.log("\n📈 Simulando trading en el mercado de predicción...");
      
      // Dar tokens a algunos traders para que puedan hacer trading
      const trader1 = deployer;
      const tradeAmount = ethers.parseUnits("100", 6); // 100 TUSDC
      
      tx = await testToken.mint(trader1.address, tradeAmount * 2n);
      await tx.wait();
      
      // Aprobar tokens para trading
      tx = await testToken.connect(trader1).approve(marketAddress, tradeAmount * 2n);
      await tx.wait();
      
      // Comprar tokens SUCCESS
      tx = await taskMarket.connect(trader1).buySuccess(tradeAmount);
      await tx.wait();
      console.log("✅ Trader compró tokens SUCCESS");
      
      // Ver precios del mercado
      const successPrice = await taskMarket.getSuccessPrice();
      const failurePrice = await taskMarket.getFailurePrice();
      console.log("💹 Precio SUCCESS:", successPrice.toString() + "%");
      console.log("💹 Precio FAILURE:", failurePrice.toString() + "%");

      // 8. Simular entrega de trabajo
      console.log("\n📝 Freelancer entrega el trabajo...");
      tx = await taskMarket.connect(freelancer).submitWork("https://github.com/freelancer/auth-web3-demo");
      await tx.wait();
      console.log("✅ Trabajo entregado");

      // 9. Simular resolución (éxito)
      console.log("\n⚖️ Resolver determina el resultado...");
      tx = await taskMarket.connect(resolver).resolveMarket(true); // true = éxito
      await tx.wait();
      console.log("✅ Mercado resuelto como EXITOSO");

      // 10. Verificar estados finales
      console.log("\n📊 Estados finales:");
      
      const freelancerBalance = await testToken.balanceOf(freelancer.address);
      console.log("Balance freelancer:", ethers.formatUnits(freelancerBalance, 6), "TUSDC");
      
      const currentState = await taskMarket.currentState();
      console.log("Estado del mercado:", currentState.toString(), "(3 = Resolved)");
      
      const wasSuccessful = await taskMarket.wasSuccessful();
      console.log("¿Fue exitoso?", wasSuccessful);

      // 11. Trader reclama ganancias
      console.log("\n💰 Trader reclama ganancias...");
      tx = await taskMarket.connect(trader1).redeemWinnings();
      await tx.wait();
      console.log("✅ Ganancias reclamadas");
      
      const trader1FinalBalance = await testToken.balanceOf(trader1.address);
      console.log("Balance final trader1:", ethers.formatUnits(trader1FinalBalance, 6), "TUSDC");
    }

    console.log("\n🎉 ¡Simulación completada exitosamente!");
    console.log("El flujo completo de Labora funciona correctamente:");
    console.log("1. ✅ Creación de mercado");
    console.log("2. ✅ Financiamiento");
    console.log("3. ✅ Aceptación por freelancer");
    console.log("4. ✅ Trading en mercado de predicción");
    console.log("5. ✅ Entrega de trabajo");
    console.log("6. ✅ Resolución del mercado");
    console.log("7. ✅ Pagos y reclamo de ganancias");

  } catch (error) {
    console.error("❌ Error durante la interacción:", error);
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
