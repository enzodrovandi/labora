const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("👥 Simulación Multi-Usuario - Labora");
  console.log("=====================================");
  
  const [deployer, client, freelancer, resolver, trader1, trader2, trader3, trader4] = await ethers.getSigners();
  
  console.log("👥 Participantes activos:");
  console.log("- Cliente:", client.address);
  console.log("- Freelancer:", freelancer.address);
  console.log("- Resolver:", resolver.address);
  console.log("- Trader 1:", trader1.address);
  console.log("- Trader 2:", trader2.address);
  console.log("- Trader 3:", trader3.address);
  console.log("- Trader 4:", trader4.address);

  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // 1. Distribuir tokens a todos los traders
    console.log("\n💰 Distribuyendo tokens a traders...");
    const tokenAmount = ethers.parseUnits("10000", 6);
    
    const traders = [trader1, trader2, trader3, trader4];
    for (let i = 0; i < traders.length; i++) {
      const tx = await testToken.mint(traders[i].address, tokenAmount);
      await tx.wait();
      console.log(`✅ ${ethers.formatUnits(tokenAmount, 6)} TUSDC enviados a Trader ${i+1}`);
    }

    // 2. Cliente crea un mercado atractivo
    console.log("\n📦 Cliente crea mercado atractivo...");
    const rewardAmount = ethers.parseUnits("5000", 6); // 5,000 TUSDC - mercado grande
    
    const tx = await marketFactory.connect(client).createMarket(
      "Desarrollar plataforma DeFi completa",
      "1. Smart contracts auditados\n2. Frontend React\n3. Tests completos\n4. Documentación técnica\n5. Deploy en testnet",
      "- Código fuente completo\n- Auditoría de seguridad\n- Demo funcional\n- Documentación de usuario\n- Video explicativo",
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
      console.log("✅ Mercado creado:", marketAddress);
      console.log("💰 Recompensa:", "5,000 TUSDC");
    }

    if (!marketAddress) {
      console.log("❌ Error: No se pudo obtener la dirección del mercado");
      return;
    }

    // 3. Cliente financia el mercado
    console.log("\n💸 Cliente financia el mercado...");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    let fundTx = await testToken.connect(client).approve(marketAddress, rewardAmount);
    await fundTx.wait();
    
    fundTx = await taskMarket.connect(client).fundMarket();
    await fundTx.wait();
    console.log("✅ Mercado financiado");

    // 4. Freelancer acepta la tarea
    console.log("\n👷 Freelancer acepta la tarea...");
    const acceptTx = await taskMarket.connect(freelancer).acceptTask();
    await acceptTx.wait();
    console.log("✅ Tarea aceptada");

    // 5. Simulación de trading multi-usuario intensivo
    console.log("\n📈 SIMULACIÓN MULTI-USUARIO - Trading intensivo...");
    
    const tradingRounds = [
      // Ronda 1: Optimismo inicial
      {
        round: 1,
        description: "Optimismo inicial - todos compran SUCCESS",
        trades: [
          { trader: trader1, type: 'success', amount: '1000' },
          { trader: trader2, type: 'success', amount: '800' },
          { trader: trader3, type: 'success', amount: '1200' },
          { trader: trader4, type: 'success', amount: '600' }
        ]
      },
      // Ronda 2: Dudas aparecen
      {
        round: 2,
        description: "Aparecen dudas - algunos compran FAILURE",
        trades: [
          { trader: trader2, type: 'failure', amount: '500' },
          { trader: trader4, type: 'failure', amount: '700' },
          { trader: trader1, type: 'success', amount: '300' }
        ]
      },
      // Ronda 3: Volatilidad
      {
        round: 3,
        description: "Volatilidad - trading mixto",
        trades: [
          { trader: trader3, type: 'failure', amount: '400' },
          { trader: trader1, type: 'failure', amount: '200' },
          { trader: trader2, type: 'success', amount: '600' },
          { trader: trader4, type: 'success', amount: '300' }
        ]
      }
    ];

    for (const round of tradingRounds) {
      console.log(`\n🎲 RONDA ${round.round}: ${round.description}`);
      
      for (const trade of round.trades) {
        try {
          const amount = ethers.parseUnits(trade.amount, 6);
          
          // Aprobar tokens
          const approveTx = await testToken.connect(trade.trader).approve(marketAddress, amount);
          await approveTx.wait();
          
          // Realizar trade
          const tradeTx = trade.type === 'success' 
            ? await taskMarket.connect(trade.trader).buySuccess(amount)
            : await taskMarket.connect(trade.trader).buyFailure(amount);
          await tradeTx.wait();
          
          console.log(`  ✅ Trader compró ${trade.amount} TUSDC en ${trade.type.toUpperCase()}`);
          
          // Mostrar precios actualizados
          const successPrice = await taskMarket.getSuccessPrice();
          const failurePrice = await taskMarket.getFailurePrice();
          console.log(`     📊 Precios: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
          
        } catch (error) {
          console.log(`  ❌ Error en trade: ${error.message}`);
        }
        
        // Pequeña pausa entre trades
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      // Pausa entre rondas
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // 6. Mostrar estado final antes de entrega
    console.log("\n📊 ESTADO ANTES DE ENTREGA:");
    const finalSuccessPrice = await taskMarket.getSuccessPrice();
    const finalFailurePrice = await taskMarket.getFailurePrice();
    console.log(`💹 Precios finales: SUCCESS ${finalSuccessPrice}% | FAILURE ${finalFailurePrice}%`);

    // 7. Freelancer entrega trabajo
    console.log("\n📝 Freelancer entrega el trabajo...");
    const submitTx = await taskMarket.connect(freelancer).submitWork("https://github.com/freelancer/defi-platform-complete");
    await submitTx.wait();
    console.log("✅ Trabajo entregado con URL del repositorio");

    // 8. Resolver evalúa y resuelve
    console.log("\n⚖️ Resolver evalúa el trabajo...");
    console.log("📋 Revisando requisitos vs entregables...");
    
    // Simular evaluación (70% probabilidad de éxito para mercado grande)
    const isSuccessful = Math.random() > 0.3; // 70% éxito
    
    const resolveTx = await taskMarket.connect(resolver).resolveMarket(isSuccessful);
    await resolveTx.wait();
    console.log(`✅ Mercado resuelto como ${isSuccessful ? 'EXITOSO' : 'FALLIDO'}`);

    // 9. Mostrar resultados finales
    console.log("\n🏆 RESULTADOS FINALES:");
    
    const freelancerBalance = await testToken.balanceOf(freelancer.address);
    console.log(`💰 Freelancer: ${ethers.formatUnits(freelancerBalance, 6)} TUSDC`);
    
    // Mostrar balances de todos los traders
    for (let i = 0; i < traders.length; i++) {
      const balance = await testToken.balanceOf(traders[i].address);
      console.log(`💰 Trader ${i+1}: ${ethers.formatUnits(balance, 6)} TUSDC`);
    }

    console.log("\n🎉 ¡Simulación multi-usuario completada!");
    console.log(`📈 El mercado se resolvió como ${isSuccessful ? 'EXITOSO' : 'FALLIDO'}`);
    console.log("💡 Ahora puedes ver los resultados en el frontend");

  } catch (error) {
    console.error("❌ Error en la simulación:", error);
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
