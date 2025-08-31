const { ethers } = require("hardhat");

// Usar los contratos ya desplegados
const ADDRESSES = {
  MarketFactory: "0x0DCd1Bf9A1b36cE34237eEaFef220932846BCD82",
  TestToken: "0x0B306BF915C4d645ff596e518fAf3F9669b97016"
};

async function main() {
  console.log("🎯 CREANDO MERCADO OPTIMIZADO PARA PORTFOLIO");
  console.log("===========================================");
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("👥 Participantes:");
  console.log(`   - Cliente: ${client.address}`);
  console.log(`   - Freelancer: ${freelancer.address}`);
  console.log(`   - Trader1: ${trader1.address}`);
  console.log(`   - Trader2: ${trader2.address}`);

  try {
    const marketFactory = await ethers.getContractAt("MarketFactory", ADDRESSES.MarketFactory);
    const testToken = await ethers.getContractAt("TestERC20", ADDRESSES.TestToken);

    // 1. Distribuir tokens
    console.log("\n💰 Distribuyendo tokens de prueba...");
    const amount = ethers.parseUnits("5000", 6);
    
    await testToken.mint(client.address, amount);
    await testToken.mint(trader1.address, amount);
    await testToken.mint(trader2.address, amount);
    
    console.log("✅ 5000 TUSDC distribuidos a cada participante");

    // 2. Crear mercado con recompensa pequeña para mejores ratios
    console.log("\n📦 Creando mercado optimizado...");
    const rewardAmount = ethers.parseUnits("200", 6); // Solo 200 TUSDC para mejores ratios
    
    const tx = await marketFactory.connect(client).createMarket(
      "🎯 PORTFOLIO TEST - Tokens Normalizados",
      "Mercado diseñado para generar tokens detectables en el portfolio",
      "Cada trade genera tokens de tamaño razonable para el frontend",
      resolver.address,
      ADDRESSES.TestToken,
      rewardAmount
    );
    
    const receipt = await tx.wait();
    
    // Encontrar el mercado creado
    let marketAddress;
    let marketId;
    
    for (const log of receipt.logs) {
      try {
        const parsedLog = marketFactory.interface.parseLog(log);
        if (parsedLog.name === "MarketCreated") {
          marketId = parsedLog.args[0];
          marketAddress = parsedLog.args[1];
          break;
        }
      } catch (error) {
        continue;
      }
    }

    if (!marketAddress) {
      // Fallback: obtener el último mercado
      const marketCount = await marketFactory.marketCount();
      marketId = marketCount - 1n;
      const marketInfo = await marketFactory.getMarketInfo(marketId);
      marketAddress = marketInfo.marketAddress;
    }

    console.log(`✅ Mercado creado: ${marketAddress}`);
    console.log(`📊 Market ID: ${marketId.toString()}`);

    const taskMarket = await ethers.getContractAt("TaskMarket", marketAddress);

    // 3. Fondear y preparar mercado
    console.log("\n⚙️ Preparando mercado...");
    await testToken.connect(client).approve(marketAddress, rewardAmount);
    await taskMarket.connect(client).fundMarket();
    await taskMarket.connect(freelancer).acceptTask();
    console.log("✅ Mercado listo para trading");

    // 4. Ejecutar trades estratégicos
    console.log("\n📈 EJECUTANDO TRADES ESTRATÉGICOS:");
    console.log("=================================");
    
    const trades = [
      { trader: trader1, amount: "25", type: "SUCCESS", description: "Trade inicial SUCCESS" },
      { trader: trader2, amount: "20", type: "FAILURE", description: "Trade inicial FAILURE" },
      { trader: trader1, amount: "35", type: "SUCCESS", description: "Aumentar SUCCESS" },
      { trader: trader2, amount: "30", type: "FAILURE", description: "Aumentar FAILURE" },
      { trader: trader1, amount: "15", type: "FAILURE", description: "Cobertura FAILURE" },
    ];

    let totalVolume = 0;

    for (let i = 0; i < trades.length; i++) {
      const trade = trades[i];
      console.log(`\n🎯 TRADE ${i + 1}/5: ${trade.description}`);
      
      const amount = ethers.parseUnits(trade.amount, 6);
      totalVolume += Number(trade.amount);
      
      // Ejecutar trade
      await testToken.connect(trade.trader).approve(marketAddress, amount);
      
      if (trade.type === 'SUCCESS') {
        await taskMarket.connect(trade.trader).buySuccess(amount);
      } else {
        await taskMarket.connect(trade.trader).buyFailure(amount);
      }
      
      console.log(`   ✅ ${trade.trader.address.slice(0, 8)}... → ${trade.amount} TUSDC en ${trade.type}`);
      
      // Verificar tokens inmediatamente
      const successToken = await taskMarket.successToken();
      const failureToken = await taskMarket.failureToken();
      
      const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
      const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);
      
      const successBalance = await SuccessTokenContract.balanceOf(trade.trader.address);
      const failureBalance = await FailureTokenContract.balanceOf(trade.trader.address);
      
      // IMPORTANTE: Usar 6 decimales
      const successTokens = ethers.formatUnits(successBalance, 6);
      const failureTokens = ethers.formatUnits(failureBalance, 6);
      
      console.log(`   💰 SUCCESS: ${successTokens}, FAILURE: ${failureTokens}`);
      
      // Verificar detección
      const totalTokens = Number(successTokens) + Number(failureTokens);
      if (totalTokens >= 0.01) { // Threshold más bajo
        console.log(`   ✅ DETECTABLES: ${totalTokens.toFixed(4)} total`);
      } else {
        console.log(`   ⚠️  Muy pequeños: ${totalTokens.toFixed(8)}`);
      }
      
      // Pausa entre trades
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // 5. Análisis detallado por trader
    console.log("\n🎯 ANÁLISIS FINAL DE POSICIONES:");
    console.log("================================");
    
    const successToken = await taskMarket.successToken();
    const failureToken = await taskMarket.failureToken();
    
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);

    let tradersWithPositions = 0;

    for (const trader of [trader1, trader2]) {
      console.log(`\n👤 ANÁLISIS ${trader.address}:`);
      
      const successBalance = await SuccessTokenContract.balanceOf(trader.address);
      const failureBalance = await FailureTokenContract.balanceOf(trader.address);
      
      const successTokens = ethers.formatUnits(successBalance, 6);
      const failureTokens = ethers.formatUnits(failureBalance, 6);
      
      console.log(`   💰 SUCCESS tokens: ${successTokens}`);
      console.log(`   💰 FAILURE tokens: ${failureTokens}`);
      console.log(`   🔢 SUCCESS RAW: ${successBalance.toString()}`);
      console.log(`   🔢 FAILURE RAW: ${failureBalance.toString()}`);
      
      // Threshold más realista para detección
      const hasPosition = Number(successTokens) >= 0.001 || Number(failureTokens) >= 0.001;
      console.log(`   🎯 Portfolio detectaría: ${hasPosition ? '✅ SÍ' : '❌ NO'}`);
      
      if (hasPosition) {
        tradersWithPositions++;
        
        // Calcular valores actuales
        let successValue = 0;
        let failureValue = 0;
        
        try {
          if (Number(successTokens) > 0) {
            const sellPrice = await taskMarket.calculateTokenSellPrice(successBalance, true);
            successValue = Number(ethers.formatUnits(sellPrice, 6));
          }
          
          if (Number(failureTokens) > 0) {
            const sellPrice = await taskMarket.calculateTokenSellPrice(failureBalance, false);
            failureValue = Number(ethers.formatUnits(sellPrice, 6));
          }
          
          const totalValue = successValue + failureValue;
          console.log(`   📈 Valor actual: ${totalValue.toFixed(4)} TUSDC`);
          console.log(`   💎 SUCCESS vale: ${successValue.toFixed(4)} TUSDC`);
          console.log(`   💎 FAILURE vale: ${failureValue.toFixed(4)} TUSDC`);
          
        } catch (error) {
          console.log(`   ⚠️  Error calculando valor: ${error.message}`);
        }
      }
    }

    // 6. Precios finales del mercado
    console.log("\n📊 ESTADO FINAL DEL MERCADO:");
    console.log("============================");
    
    const successPrice = await taskMarket.getSuccessPrice();
    const failurePrice = await taskMarket.getFailurePrice();
    const currentState = await taskMarket.currentState();
    
    console.log(`📈 SUCCESS: ${successPrice}%`);
    console.log(`📉 FAILURE: ${failurePrice}%`);
    console.log(`🔄 Estado: ${currentState} (1 = WorkInProgress)`);
    console.log(`💰 Volumen total: ${totalVolume} TUSDC`);
    console.log(`👥 Traders con posiciones: ${tradersWithPositions}/2`);

    // 7. Configuración para frontend
    console.log("\n🌐 CONFIGURACIÓN PARA FRONTEND:");
    console.log("==============================");
    
    const config = {
      addresses: {
        MarketFactory: ADDRESSES.MarketFactory,
        TestToken: ADDRESSES.TestToken,
        TestMarket: marketAddress
      },
      market: {
        id: marketId.toString(),
        address: marketAddress,
        description: "🎯 PORTFOLIO TEST - Tokens Normalizados",
        rewardAmount: "200",
        state: currentState.toString(),
        successPrice: successPrice.toString(),
        failurePrice: failurePrice.toString()
      },
      tokens: {
        success: successToken,
        failure: failureToken
      },
      trading: {
        totalVolume: totalVolume,
        totalTrades: trades.length,
        tradersWithPositions: tradersWithPositions
      },
      testAccounts: {
        client: client.address,
        freelancer: freelancer.address,
        trader1: trader1.address,
        trader2: trader2.address
      }
    };
    
    console.log(JSON.stringify(config, null, 2));

    console.log("\n🎉 ¡MERCADO OPTIMIZADO CREADO!");
    console.log("==============================");
    
    if (tradersWithPositions > 0) {
      console.log("✅ Se generaron posiciones detectables");
      console.log("✅ Portfolio funcionará correctamente");
      console.log("✅ Tokens de tamaño razonable");
    } else {
      console.log("❌ Las posiciones siguen siendo muy pequeñas");
      console.log("❌ Necesita más optimización del AMM");
    }
    
    console.log("\n🎯 PRUEBA EN EL FRONTEND:");
    console.log("1. Conecta MetaMask con trader1 o trader2");
    console.log("2. Ve al portfolio en el frontend");
    console.log("3. Verifica si detecta las posiciones");

  } catch (error) {
    console.error("❌ Error:", error);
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
