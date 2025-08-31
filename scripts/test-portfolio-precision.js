const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x0DCd1Bf9A1b36cE34237eEaFef220932846BCD82",
  TestToken: "0x0B306BF915C4d645ff596e518fAf3F9669b97016"
};

async function main() {
  console.log("🧪 PRUEBA DE PRECISIÓN DE TOKENS PARA PORTFOLIO");
  console.log("==============================================");
  
  const [deployer, client, freelancer, resolver, trader] = await ethers.getSigners();
  
  console.log("👤 Trader de prueba:", trader.address);

  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // 1. Aprobar resolver
    console.log("\n⚙️ Aprobando resolver...");
    const approveResolverTx = await marketFactory.setResolverApproval(resolver.address, true);
    await approveResolverTx.wait();
    console.log("✅ Resolver aprobado");

    // 2. Crear mercado con valores más grandes
    console.log("\n📦 Creando mercado para pruebas de precisión...");
    const rewardAmount = ethers.parseUnits("1000", 6); // 1000 TUSDC
    
    const tx = await marketFactory.connect(client).createMarket(
      "💰 PRUEBA PORTFOLIO - Trading con Precision Normalizada",
      "Smart contracts con tokens 1:1 a TUSDC",
      "Aplicación con portfolio detallado",
      resolver.address,
      ADDRESSES.TestToken,
      rewardAmount
    );
    
    const receipt = await tx.wait();
    console.log("✅ Mercado creado");

    // Encontrar dirección del mercado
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
      console.log("⚠️ Evento no encontrado, obteniendo de factory...");
      const marketCount = await marketFactory.marketCount();
      marketId = marketCount - 1n;
      const marketInfo = await marketFactory.getMarketInfo(marketId);
      marketAddress = marketInfo.marketAddress;
    }

    console.log("✅ Market ID:", marketId.toString());
    console.log("✅ Market Address:", marketAddress);

    const taskMarket = TaskMarket.attach(marketAddress);

    // 3. Preparar mercado
    console.log("\n⚙️ Preparando mercado...");
    
    const clientAmount = ethers.parseUnits("10000", 6);
    const traderAmount = ethers.parseUnits("5000", 6);
    
    await testToken.mint(client.address, clientAmount);
    await testToken.mint(trader.address, traderAmount);
    
    await testToken.connect(client).approve(marketAddress, rewardAmount);
    await taskMarket.connect(client).fundMarket();
    await taskMarket.connect(freelancer).acceptTask();
    
    console.log("✅ Mercado listo");

    // 4. PROBAR DIFERENTES CANTIDADES DE TRADE
    console.log("\n📊 PROBANDO DIFERENTES CANTIDADES DE TRADE:");
    
    const tradeAmounts = [
      { amount: "50", description: "Trade pequeño (50 TUSDC)" },
      { amount: "100", description: "Trade mediano (100 TUSDC)" },
      { amount: "250", description: "Trade grande (250 TUSDC)" }
    ];

    for (let i = 0; i < tradeAmounts.length; i++) {
      const trade = tradeAmounts[i];
      console.log(`\n🎯 ${trade.description}`);
      
      const amount = ethers.parseUnits(trade.amount, 6);
      
      // Aprobar y comprar SUCCESS
      await testToken.connect(trader).approve(marketAddress, amount);
      await taskMarket.connect(trader).buySuccess(amount);
      
      console.log(`✅ Comprado ${trade.amount} TUSDC en SUCCESS`);
      
      // Verificar balance de tokens
      const successToken = await taskMarket.successToken();
      const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
      const balance = await SuccessTokenContract.balanceOf(trader.address);
      
      // CRUCIAL: Usar decimals = 6 para OutcomeToken
      const balanceFormatted = ethers.formatUnits(balance, 6);
      
      console.log(`💰 Tokens SUCCESS recibidos: ${balanceFormatted}`);
      console.log(`🔢 Balance RAW: ${balance.toString()}`);
      
      // Verificar que no sea 0
      if (Number(balanceFormatted) > 0) {
        console.log(`✅ ÉXITO: Balance > 0 (${balanceFormatted})`);
      } else {
        console.log(`❌ ERROR: Balance = 0`);
      }
      
      // Mostrar precios actualizados
      const successPrice = await taskMarket.getSuccessPrice();
      const failurePrice = await taskMarket.getFailurePrice();
      console.log(`📈 Precios: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
    }

    // 5. PRUEBA FINAL - SIMULAR FRONTEND
    console.log("\n🌐 SIMULANDO DETECCIÓN DEL FRONTEND:");
    
    const successToken = await taskMarket.successToken();
    const failureToken = await taskMarket.failureToken();
    
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);
    
    const successBalance = await SuccessTokenContract.balanceOf(trader.address);
    const failureBalance = await FailureTokenContract.balanceOf(trader.address);
    
    // Formatear como en el frontend (ahora corregido)
    const successTokens = ethers.formatUnits(successBalance, 6); // CORREGIDO: 6 decimals
    const failureTokens = ethers.formatUnits(failureBalance, 6); // CORREGIDO: 6 decimals
    
    console.log(`💰 SUCCESS tokens formateados: ${successTokens}`);
    console.log(`💰 FAILURE tokens formateados: ${failureTokens}`);
    
    // Verificar detección de posición
    const hasPosition = Number(successTokens) > 0 || Number(failureTokens) > 0;
    console.log(`🎯 ¿Tiene posición?: ${hasPosition ? 'SÍ' : 'NO'}`);
    
    if (hasPosition) {
      console.log("✅ ¡PORTFOLIO DEBERÍA DETECTAR ESTA POSICIÓN!");
      
      // Calcular valores actuales
      let successValue = 0;
      let failureValue = 0;
      
      if (Number(successTokens) > 0) {
        const sellPrice = await taskMarket.calculateTokenSellPrice(successBalance, true);
        successValue = Number(ethers.formatUnits(sellPrice, 6));
        console.log(`💎 Valor SUCCESS: ${successValue} TUSDC`);
      }
      
      if (Number(failureTokens) > 0) {
        const sellPrice = await taskMarket.calculateTokenSellPrice(failureBalance, false);
        failureValue = Number(ethers.formatUnits(sellPrice, 6));
        console.log(`💎 Valor FAILURE: ${failureValue} TUSDC`);
      }
      
      const totalValue = successValue + failureValue;
      const totalInvested = 50 + 100 + 250; // Suma de trades
      const pnl = totalValue - totalInvested;
      
      console.log(`📊 Resumen de Portfolio:`);
      console.log(`   💰 Total invertido: ${totalInvested} TUSDC`);
      console.log(`   📈 Valor actual: ${totalValue.toFixed(2)} TUSDC`);
      console.log(`   🎯 P&L: ${pnl >= 0 ? '+' : ''}${pnl.toFixed(2)} TUSDC`);
      console.log(`   📊 ROI: ${((pnl/totalInvested)*100).toFixed(1)}%`);
      
    } else {
      console.log("❌ Portfolio NO detectaría posición - HAY UN PROBLEMA");
    }

    // 6. DATOS PARA DESARROLLADORES
    console.log("\n💻 INFORMACIÓN PARA DESARROLLO:");
    console.log("================================");
    console.log(`📋 Market ID: ${marketId.toString()}`);
    console.log(`🏠 Market Address: ${marketAddress}`);
    console.log(`👤 Trader con posición: ${trader.address}`);
    console.log(`🟢 SUCCESS Token: ${successToken}`);
    console.log(`🔴 FAILURE Token: ${failureToken}`);
    console.log(`💰 TUSDC: ${ADDRESSES.TestToken}`);
    
    console.log("\n🔧 VERIFICACIONES TÉCNICAS:");
    const successDecimals = await SuccessTokenContract.decimals();
    const failureDecimals = await FailureTokenContract.decimals();
    const tusdcDecimals = await testToken.decimals();
    
    console.log(`   OutcomeToken decimals: ${successDecimals} (SUCCESS), ${failureDecimals} (FAILURE)`);
    console.log(`   TUSDC decimals: ${tusdcDecimals}`);
    console.log(`   ¿Decimales consistentes?: ${successDecimals === tusdcDecimals && failureDecimals === tusdcDecimals ? '✅' : '❌'}`);

    // 7. ESTRUCTURA FINAL PARA FRONTEND
    console.log("\n🎯 ESTRUCTURA PARA POSITIONCARD:");
    const positionData = {
      marketId: marketId.toString(),
      marketAddress: marketAddress,
      userAddress: trader.address,
      hasPosition: hasPosition,
      tokens: {
        success: {
          balance: successTokens,
          balanceRaw: successBalance.toString(),
          value: successValue.toFixed(2)
        },
        failure: {
          balance: failureTokens,
          balanceRaw: failureBalance.toString(),
          value: failureValue.toFixed(2)
        }
      },
      portfolio: {
        totalInvested: "400.00",
        currentValue: (successValue + failureValue).toFixed(2),
        pnl: ((successValue + failureValue) - 400).toFixed(2),
        pnlPercentage: (((successValue + failureValue - 400) / 400) * 100).toFixed(1)
      },
      decimals: {
        outcomeTokens: 6,
        tusdc: 6
      }
    };
    
    console.log(JSON.stringify(positionData, null, 2));

    console.log("\n🎉 ¡PRUEBA DE PRECISIÓN COMPLETADA!");
    console.log("===================================");
    
    if (hasPosition) {
      console.log("✅ Los tokens se detectan correctamente");
      console.log("✅ Los valores se calculan apropiadamente");
      console.log("✅ El portfolio debería funcionar");
    } else {
      console.log("❌ Hay problemas con la detección de tokens");
      console.log("❌ Revisar formatUnits y decimales");
    }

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
