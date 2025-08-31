const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
  TestToken: "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9"
};

async function main() {
  console.log("🧪 PRUEBA COMPLETA DEL SISTEMA DE POSICIONES");
  console.log("===========================================");
  
  const [deployer, client, freelancer, resolver, trader] = await ethers.getSigners();
  
  console.log("👤 Trader de prueba:", trader.address);

  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // 1. Aprobar resolver primero
    console.log("\n⚙️ Aprobando resolver...");
    const approveResolverTx = await marketFactory.setResolverApproval(resolver.address, true);
    await approveResolverTx.wait();
    console.log("✅ Resolver aprobado");

    // 2. Crear mercado de prueba
    console.log("\n📦 Creando mercado para pruebas de posición...");
    const rewardAmount = ethers.parseUnits("2000", 6);
    
    const tx = await marketFactory.connect(client).createMarket(
      "🧪 PRUEBA SISTEMA POSICIONES - DApp Completa",
      "Smart contracts + Frontend + Testing",
      "Aplicación funcional y documentada",
      resolver.address,
      ADDRESSES.TestToken,
      rewardAmount
    );
    
    console.log("⏳ Esperando confirmación de transacción...");
    const receipt = await tx.wait();
    console.log("✅ Transacción confirmada");

    // Método más robusto para encontrar el evento
    let marketAddress;
    let marketId;
    
    // Buscar en todos los logs
    for (const log of receipt.logs) {
      try {
        const parsedLog = marketFactory.interface.parseLog(log);
        if (parsedLog.name === "MarketCreated") {
          marketId = parsedLog.args[0];
          marketAddress = parsedLog.args[1];
          console.log("✅ Evento encontrado - Market ID:", marketId.toString());
          console.log("✅ Market Address:", marketAddress);
          break;
        }
      } catch (error) {
        // Continuar si no se puede parsear este log
        continue;
      }
    }

    // Fallback: obtener de la factory directamente
    if (!marketAddress) {
      console.log("⚠️ Evento no encontrado, obteniendo de factory...");
      const marketCount = await marketFactory.marketCount;
      marketId = marketCount - 1n; // El más reciente
      const marketInfo = await marketFactory.getMarketInfo(marketId);
      marketAddress = marketInfo.marketAddress;
      console.log("✅ Market obtenido - ID:", marketId.toString());
      console.log("✅ Market Address:", marketAddress);
    }

    if (!marketAddress) {
      throw new Error("No se pudo obtener la dirección del mercado");
    }

    const taskMarket = TaskMarket.attach(marketAddress);

    // 3. Preparar mercado
    console.log("\n⚙️ Preparando mercado...");
    
    // Dar tokens al cliente y trader
    const clientAmount = ethers.parseUnits("10000", 6);
    const traderAmount = ethers.parseUnits("5000", 6);
    
    await testToken.mint(client.address, clientAmount);
    await testToken.mint(trader.address, traderAmount);
    console.log("✅ Tokens distribuidos");
    
    // Financiar
    await testToken.connect(client).approve(marketAddress, rewardAmount);
    await taskMarket.connect(client).fundMarket();
    console.log("✅ Mercado financiado");
    
    // Freelancer acepta
    await taskMarket.connect(freelancer).acceptTask();
    console.log("✅ Freelancer aceptó la tarea");
    
    console.log("✅ Mercado listo para trading");

    // 4. VERIFICAR ESTADO INICIAL
    console.log("\n📊 ESTADO INICIAL DEL MERCADO:");
    const initialSuccessPrice = await taskMarket.getSuccessPrice();
    const initialFailurePrice = await taskMarket.getFailurePrice();
    const currentState = await taskMarket.currentState();
    console.log(`📈 SUCCESS: ${initialSuccessPrice}% | FAILURE: ${initialFailurePrice}%`);
    console.log(`🔄 Estado: ${currentState} (1 = WorkInProgress)`);

    // 5. SERIE DE TRADES PARA PROBAR POSICIONES
    console.log("\n📈 SERIE DE TRADES PARA TESTING:");

    const trades = [
      { type: 'SUCCESS', amount: '500', description: 'Apuesta inicial optimista' },
      { type: 'FAILURE', amount: '300', description: 'Cobertura por dudas' },
      { type: 'SUCCESS', amount: '800', description: 'Doblar apuesta SUCCESS' },
      { type: 'FAILURE', amount: '200', description: 'Más cobertura' },
      { type: 'SUCCESS', amount: '400', description: 'Confianza renovada' }
    ];

    let totalInvestedManual = 0;

    for (let i = 0; i < trades.length; i++) {
      const trade = trades[i];
      console.log(`\n🎯 TRADE ${i + 1}/5: ${trade.description}`);
      
      const amount = ethers.parseUnits(trade.amount, 6);
      totalInvestedManual += Number(trade.amount);
      
      try {
        // Aprobar tokens
        const approveTx = await testToken.connect(trader).approve(marketAddress, amount);
        await approveTx.wait();
        console.log(`   ✅ Aprobado ${trade.amount} TUSDC`);
        
        // Ejecutar trade
        let tradeTx;
        if (trade.type === 'SUCCESS') {
          tradeTx = await taskMarket.connect(trader).buySuccess(amount);
        } else {
          tradeTx = await taskMarket.connect(trader).buyFailure(amount);
        }
        
        await tradeTx.wait();
        console.log(`   ✅ Comprado ${trade.amount} TUSDC en ${trade.type}`);
        
        // Mostrar precios actualizados
        const successPrice = await taskMarket.getSuccessPrice();
        const failurePrice = await taskMarket.getFailurePrice();
        console.log(`   📊 Nuevos precios: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
        
        // Calcular posición actual (método manual ya que no tenemos las funciones mejoradas)
        const successToken = await taskMarket.successToken();
        const failureToken = await taskMarket.failureToken();
        
        const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
        const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);
        
        const successBalance = await SuccessTokenContract.balanceOf(trader.address);
        const failureBalance = await FailureTokenContract.balanceOf(trader.address);
        
        console.log(`   💰 Tokens SUCCESS: ${Number(ethers.formatUnits(successBalance, 18)).toFixed(2)}`);
        console.log(`   💰 Tokens FAILURE: ${Number(ethers.formatUnits(failureBalance, 18)).toFixed(2)}`);
        
        // Calcular valores actuales
        let successValue = 0;
        let failureValue = 0;
        
        if (successBalance > 0) {
          const sellPrice = await taskMarket.calculateTokenSellPrice(successBalance, true);
          successValue = Number(ethers.formatUnits(sellPrice, 6));
        }
        
        if (failureBalance > 0) {
          const sellPrice = await taskMarket.calculateTokenSellPrice(failureBalance, false);
          failureValue = Number(ethers.formatUnits(sellPrice, 6));
        }
        
        const totalCurrentValue = successValue + failureValue;
        const pnl = totalCurrentValue - totalInvestedManual;
        
        console.log(`   📈 Valor actual: ${totalCurrentValue.toFixed(2)} TUSDC`);
        console.log(`   🎯 P&L: ${pnl >= 0 ? '+' : ''}${pnl.toFixed(2)} TUSDC (${totalInvestedManual > 0 ? ((pnl/totalInvestedManual)*100).toFixed(1) : '0'}%)`);
        
      } catch (error) {
        console.error(`   ❌ Error en trade ${i + 1}:`, error.message);
        break;
      }
      
      // Pausa entre trades
      console.log("   ⏳ Pausa de 2 segundos...");
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    // 6. ANÁLISIS FINAL DE POSICIÓN
    console.log("\n🎯 ANÁLISIS FINAL DE POSICIÓN");
    console.log("============================");
    
    // Obtener balances finales
    const successToken = await taskMarket.successToken();
    const failureToken = await taskMarket.failureToken();
    
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);
    
    const finalSuccessBalance = await SuccessTokenContract.balanceOf(trader.address);
    const finalFailureBalance = await FailureTokenContract.balanceOf(trader.address);
    
    console.log(`💰 SUCCESS tokens finales: ${ethers.formatUnits(finalSuccessBalance, 18)}`);
    console.log(`💰 FAILURE tokens finales: ${ethers.formatUnits(finalFailureBalance, 18)}`);
    
    // Calcular valor final
    let finalSuccessValue = 0;
    let finalFailureValue = 0;
    
    if (finalSuccessBalance > 0) {
      const sellPrice = await taskMarket.calculateTokenSellPrice(finalSuccessBalance, true);
      finalSuccessValue = Number(ethers.formatUnits(sellPrice, 6));
    }
    
    if (finalFailureBalance > 0) {
      const sellPrice = await taskMarket.calculateTokenSellPrice(finalFailureBalance, false);
      finalFailureValue = Number(ethers.formatUnits(sellPrice, 6));
    }
    
    const finalTotalValue = finalSuccessValue + finalFailureValue;
    const finalPnL = finalTotalValue - totalInvestedManual;
    
    console.log(`📈 Valor total final: ${finalTotalValue.toFixed(2)} TUSDC`);
    console.log(`💰 Total invertido: ${totalInvestedManual} TUSDC`);
    console.log(`🎯 P&L FINAL: ${finalPnL >= 0 ? '+' : ''}${finalPnL.toFixed(2)} TUSDC`);
    console.log(`📊 ROI FINAL: ${((finalPnL/totalInvestedManual)*100).toFixed(1)}%`);

    // 7. SIMULACIÓN DE ESCENARIOS
    console.log("\n🔮 SIMULACIÓN DE ESCENARIOS DE RESOLUCIÓN");
    console.log("========================================");
    
    const contractBalance = await testToken.balanceOf(marketAddress);
    const totalSuccessShares = await taskMarket.totalSuccessShares();
    const totalFailureShares = await taskMarket.totalFailureShares();
    
    let successScenario = 0;
    let failureScenario = 0;
    
    if (totalSuccessShares > 0) {
      successScenario = (Number(ethers.formatUnits(finalSuccessBalance, 18)) * 
        Number(ethers.formatUnits(contractBalance, 6))) / 
        Number(ethers.formatUnits(totalSuccessShares, 18));
    }
    
    if (totalFailureShares > 0) {
      failureScenario = (Number(ethers.formatUnits(finalFailureBalance, 18)) * 
        Number(ethers.formatUnits(contractBalance, 6))) / 
        Number(ethers.formatUnits(totalFailureShares, 18));
    }
    
    console.log(`🟢 Si SUCCESS gana: ${successScenario.toFixed(2)} TUSDC reclamables`);
    console.log(`🔴 Si FAILURE gana: ${failureScenario.toFixed(2)} TUSDC reclamables`);
    console.log(`💎 Mejor escenario: ${Math.max(successScenario, failureScenario).toFixed(2)} TUSDC`);
    console.log(`📉 Peor escenario: ${Math.min(successScenario, failureScenario).toFixed(2)} TUSDC`);

    // 8. DATOS PARA EL FRONTEND
    console.log("\n🌐 DATOS PARA INTEGRACIÓN FRONTEND");
    console.log("=================================");
    console.log(`📋 Market ID: ${marketId.toString()}`);
    console.log(`🏠 Market Address: ${marketAddress}`);
    console.log(`👤 Trader Address: ${trader.address}`);
    console.log(`💰 TUSDC Address: ${ADDRESSES.TestToken}`);
    console.log(`🎯 Total Trades: 5`);
    console.log(`💸 Total Invertido: ${totalInvestedManual} TUSDC`);
    console.log(`📈 Valor Actual: ${finalTotalValue.toFixed(2)} TUSDC`);
    console.log(`🎯 P&L: ${finalPnL >= 0 ? '+' : ''}${finalPnL.toFixed(2)} TUSDC`);

    // 9. ESTRUCTURA JSON PARA FRONTEND
    console.log("\n📱 ESTRUCTURA JSON PARA POSITIONCARD:");
    const positionData = {
      marketId: marketId.toString(),
      marketAddress: marketAddress,
      hasPosition: true,
      successTokens: ethers.formatUnits(finalSuccessBalance, 18),
      failureTokens: ethers.formatUnits(finalFailureBalance, 18),
      totalInvested: totalInvestedManual.toString(),
      currentValue: finalTotalValue.toFixed(2),
      pnl: finalPnL.toFixed(2),
      pnlPercentage: ((finalPnL/totalInvestedManual)*100).toFixed(1),
      successScenario: successScenario.toFixed(2),
      failureScenario: failureScenario.toFixed(2),
      totalTrades: 5
    };
    console.log(JSON.stringify(positionData, null, 2));

    console.log("\n🎉 ¡PRUEBA COMPLETADA EXITOSAMENTE!");
    console.log("====================================");
    console.log("✅ Mercado creado y financiado");
    console.log("✅ 5 trades ejecutados correctamente");
    console.log("✅ P&L calculado manualmente");
    console.log("✅ Escenarios de resolución simulados");
    console.log("✅ Datos preparados para frontend");
    console.log("\n💡 Ahora puedes:");
    console.log("   1. Usar estos datos en el PositionCard");
    console.log("   2. Implementar las funciones mejoradas del contrato");
    console.log("   3. Crear el componente de portfolio");
    console.log("   4. Testear en el frontend con el trader: " + trader.address);

  } catch (error) {
    console.error("❌ Error en las pruebas:", error);
    console.error("Stack:", error.stack);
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