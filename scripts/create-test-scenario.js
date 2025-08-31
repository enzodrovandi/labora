const { ethers } = require("hardhat");

// Direcciones actualizadas de los contratos
const ADDRESSES = {
  MarketFactory: "0x610178dA211FEF7D417bC0e6FeD39F05609AD788",
  TestToken: "0xA51c1fc2f0D1a1b8494Ed1FE312d7C3a78Ed91C0"
};

async function main() {
  console.log("🎯 CREANDO ESCENARIO DE PRUEBA CON GANANCIAS REALES");
  console.log("=================================================");
  
  const [deployer, client, freelancer, resolver, bigTrader, smallTrader, mediumTrader] = await ethers.getSigners();
  
  console.log("👥 Participantes:");
  console.log(`- Cliente: ${client.address}`);
  console.log(`- Freelancer: ${freelancer.address}`);
  console.log(`- Resolver: ${resolver.address}`);
  console.log(`- BigTrader: ${bigTrader.address}`);
  console.log(`- SmallTrader: ${smallTrader.address}`);
  console.log(`- MediumTrader: ${mediumTrader.address}`);

  // Conectar a contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // 1. Distribuir tokens a todos
    console.log("\n💰 Distribuyendo TUSDC...");
    const participants = [client, freelancer, bigTrader, smallTrader, mediumTrader];
    const amounts = [
      ethers.parseUnits("20000", 6), // Cliente: 20,000
      ethers.parseUnits("10000", 6), // Freelancer: 10,000
      ethers.parseUnits("15000", 6), // BigTrader: 15,000
      ethers.parseUnits("5000", 6),  // SmallTrader: 5,000
      ethers.parseUnits("8000", 6)   // MediumTrader: 8,000
    ];

    for (let i = 0; i < participants.length; i++) {
      const tx = await testToken.mint(participants[i].address, amounts[i]);
      await tx.wait();
      console.log(`✅ ${ethers.formatUnits(amounts[i], 6)} TUSDC → ${participants[i].address.slice(0, 6)}...${participants[i].address.slice(-4)}`);
    }

    // 2. Aprobar resolver
    console.log("\n⚙️ Aprobando resolver...");
    await marketFactory.setResolverApproval(resolver.address, true);
    console.log("✅ Resolver aprobado");

    // 3. Crear mercado
    console.log("\n📦 Creando mercado de prueba...");
    const rewardAmount = ethers.parseUnits("5000", 6);
    
    const createTx = await marketFactory.connect(client).createMarket(
      "🎯 MERCADO DE PRUEBA - Desarrollar Dashboard Analytics",
      "1. Componentes React modernos\n2. Gráficos interactivos\n3. API REST integrada\n4. Tests completos",
      "- Código fuente en GitHub\n- Demo en vivo\n- Documentación técnica\n- Video explicativo",
      resolver.address,
      ADDRESSES.TestToken,
      rewardAmount
    );
    
    const receipt = await createTx.wait();
    const marketCreatedEvent = receipt.logs.find(
      log => log.fragment && log.fragment.name === "MarketCreated"
    );
    
    const marketAddress = marketCreatedEvent.args[1];
    console.log("✅ Mercado creado:", marketAddress);

    // 3. Financiar mercado
    console.log("\n💸 Financiando mercado...");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    await testToken.connect(client).approve(marketAddress, rewardAmount);
    await taskMarket.connect(client).fundMarket();
    console.log("✅ Mercado financiado");

    // 4. Freelancer acepta
    console.log("\n👷 Freelancer acepta...");
    await taskMarket.connect(freelancer).acceptTask();
    console.log("✅ Tarea aceptada");

    // 5. Trading con diferentes estrategias
    console.log("\n📈 TRADING MULTI-ESTRATEGIA...");
    
    // BigTrader apuesta fuerte por SUCCESS
    console.log("🎲 BigTrader apuesta 8,000 TUSDC por SUCCESS...");
    const bigAmount = ethers.parseUnits("8000", 6);
    await testToken.connect(bigTrader).approve(marketAddress, bigAmount);
    await taskMarket.connect(bigTrader).buySuccess(bigAmount);
    
    let successPrice = await taskMarket.getSuccessPrice();
    console.log(`📊 Precio SUCCESS después: ${successPrice}%`);

    // SmallTrader apuesta pequeño por SUCCESS
    console.log("🎲 SmallTrader apuesta 1,000 TUSDC por SUCCESS...");
    const smallAmount = ethers.parseUnits("1000", 6);
    await testToken.connect(smallTrader).approve(marketAddress, smallAmount);
    await taskMarket.connect(smallTrader).buySuccess(smallAmount);
    
    successPrice = await taskMarket.getSuccessPrice();
    console.log(`📊 Precio SUCCESS después: ${successPrice}%`);

    // MediumTrader apuesta por FAILURE (va a perder)
    console.log("🎲 MediumTrader apuesta 3,000 TUSDC por FAILURE...");
    const mediumAmount = ethers.parseUnits("3000", 6);
    await testToken.connect(mediumTrader).approve(marketAddress, mediumAmount);
    await taskMarket.connect(mediumTrader).buyFailure(mediumAmount);
    
    const failurePrice = await taskMarket.getFailurePrice();
    successPrice = await taskMarket.getSuccessPrice();
    console.log(`📊 Precios finales: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);

    // 6. Verificar posiciones antes de resolución
    console.log("\n📊 POSICIONES ANTES DE RESOLUCIÓN:");
    
    const bigTraderPos = await taskMarket.getUserPosition(bigTrader.address);
    const smallTraderPos = await taskMarket.getUserPosition(smallTrader.address);
    const mediumTraderPos = await taskMarket.getUserPosition(mediumTrader.address);
    
    console.log(`🏆 BigTrader - Potencial ganancia SUCCESS: ${ethers.formatUnits(bigTraderPos.potentialSuccessWinnings, 6)} TUSDC`);
    console.log(`🏆 SmallTrader - Potencial ganancia SUCCESS: ${ethers.formatUnits(smallTraderPos.potentialSuccessWinnings, 6)} TUSDC`);
    console.log(`😔 MediumTrader - Potencial ganancia FAILURE: ${ethers.formatUnits(mediumTraderPos.potentialFailureWinnings, 6)} TUSDC`);

    // 7. Freelancer entrega trabajo
    console.log("\n📝 Freelancer entrega trabajo...");
    await taskMarket.connect(freelancer).submitWork("https://github.com/freelancer/analytics-dashboard");
    console.log("✅ Trabajo entregado");

    // 8. Resolver marca como exitoso
    console.log("\n⚖️ Resolver marca como EXITOSO...");
    await taskMarket.connect(resolver).resolveMarket(true);
    console.log("🎉 ¡MERCADO RESUELTO COMO EXITOSO!");

    // 9. Mostrar ganancias finales
    console.log("\n🏆 GANANCIAS FINALES RECLAMABLES:");
    
    const bigTraderFinalPos = await taskMarket.getUserPosition(bigTrader.address);
    const smallTraderFinalPos = await taskMarket.getUserPosition(smallTrader.address);
    const mediumTraderFinalPos = await taskMarket.getUserPosition(mediumTrader.address);
    
    console.log(`💰 BigTrader puede reclamar: ${ethers.formatUnits(bigTraderFinalPos.potentialSuccessWinnings, 6)} TUSDC`);
    console.log(`💰 SmallTrader puede reclamar: ${ethers.formatUnits(smallTraderFinalPos.potentialSuccessWinnings, 6)} TUSDC`);
    console.log(`💸 MediumTrader perdió: 3,000 TUSDC (apostó por FAILURE)`);

    console.log("\n🦊 CUENTAS PARA METAMASK:");
    console.log("========================");
    console.log(`🏆 BigTrader (GANADOR): ${bigTrader.address}`);
    console.log(`   Clave: 0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a`);
    console.log(`🏆 SmallTrader (GANADOR): ${smallTrader.address}`);
    console.log(`   Clave: 0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba`);
    console.log(`😔 MediumTrader (PERDEDOR): ${mediumTrader.address}`);
    console.log(`   Clave: 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a`);

    console.log("\n🎊 ¡ESCENARIO COMPLETO CREADO!");
    console.log("Ahora puedes probar el frontend en http://localhost:3000");

  } catch (error) {
    console.error("❌ Error:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
