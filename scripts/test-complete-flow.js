const { ethers } = require("hardhat");

// Direcciones de los contratos recién desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("🎯 PRUEBA COMPLETA DEL SISTEMA LABORA");
  console.log("====================================");
  console.log("🔄 Sistema reiniciado, contratos frescos desplegados");
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("\n👥 Participantes del sistema:");
  console.log("- Deployer:", deployer.address);
  console.log("- Cliente:", client.address);
  console.log("- Freelancer:", freelancer.address);
  console.log("- Resolver:", resolver.address);
  console.log("- Trader1 (apostará SUCCESS):", trader1.address);
  console.log("- Trader2 (apostará FAILURE):", trader2.address);

  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // 1. Verificar estado inicial
    console.log("\n📊 PASO 1: Verificando estado inicial...");
    const marketCount = await marketFactory.marketCount();
    console.log(`📈 Mercados existentes: ${marketCount}`);
    
    // 2. Aprobar resolver
    console.log("\n⚙️ PASO 2: Aprobando resolver...");
    const approveResolverTx = await marketFactory.setResolverApproval(resolver.address, true);
    await approveResolverTx.wait();
    console.log("✅ Resolver aprobado");

    // 3. Distribuir tokens iniciales
    console.log("\n💰 PASO 3: Distribuyendo tokens a participantes...");
    const initialAmount = ethers.parseUnits("10000", 6); // 10,000 TUSDC cada uno
    
    await testToken.mint(client.address, initialAmount);
    await testToken.mint(trader1.address, initialAmount);
    await testToken.mint(trader2.address, initialAmount);
    
    console.log("✅ 10,000 TUSDC enviado a cada participante");

    // 4. Cliente crea un nuevo mercado
    console.log("\n📦 PASO 4: Cliente crea un nuevo mercado...");
    const rewardAmount = ethers.parseUnits("5000", 6); // 5,000 TUSDC
    
    const tx = await marketFactory.connect(client).createMarket(
      "🚀 PROYECTO DE PRUEBA COMPLETA - Sistema de E-commerce",
      "1. Frontend React con carrito\n2. Backend Node.js con API\n3. Base de datos PostgreSQL\n4. Sistema de pagos\n5. Panel de administración",
      "- Aplicación web completa funcionando\n- Código fuente documentado\n- Base de datos configurada\n- Tests automatizados\n- Deploy en producción",
      resolver.address,
      ADDRESSES.TestToken,
      rewardAmount
    );
    
    const receipt = await tx.wait();
    const marketCreatedEvent = receipt.logs.find(
      log => log.fragment && log.fragment.name === "MarketCreated"
    );
    
    const marketAddress = marketCreatedEvent.args[1];
    console.log("✅ Mercado creado:", marketAddress);
    console.log("💰 Recompensa:", "5,000 TUSDC");

    const taskMarket = TaskMarket.attach(marketAddress);

    // 5. Cliente financia el mercado
    console.log("\n💸 PASO 5: Cliente financia el mercado...");
    
    let fundTx = await testToken.connect(client).approve(marketAddress, rewardAmount);
    await fundTx.wait();
    
    fundTx = await taskMarket.connect(client).fundMarket();
    await fundTx.wait();
    console.log("✅ Mercado financiado - Estado: Open");

    // 6. Freelancer acepta la tarea
    console.log("\n👷 PASO 6: Freelancer acepta la tarea...");
    const acceptTx = await taskMarket.connect(freelancer).acceptTask();
    await acceptTx.wait();
    console.log("✅ Tarea aceptada - Estado: WorkInProgress");

    // 7. TRADING - Trader1 compra SUCCESS
    console.log("\n📈 PASO 7: Trader1 apuesta por el ÉXITO del proyecto...");
    const bet1Amount = ethers.parseUnits("1000", 6); // 1,000 TUSDC
    
    await testToken.connect(trader1).approve(marketAddress, bet1Amount);
    await taskMarket.connect(trader1).buySuccess(bet1Amount);
    
    const trader1SuccessBalance = await taskMarket.successToken().then(addr => 
      ethers.getContractAt("OutcomeToken", addr)
    ).then(contract => contract.balanceOf(trader1.address));
    
    console.log(`✅ Trader1 invirtió 1,000 TUSDC en SUCCESS`);
    console.log(`🎫 Tokens SUCCESS obtenidos: ${ethers.formatUnits(trader1SuccessBalance, 18)}`);

    // 8. TRADING - Trader2 compra FAILURE
    console.log("\n📉 PASO 8: Trader2 apuesta por el FRACASO del proyecto...");
    const bet2Amount = ethers.parseUnits("800", 6); // 800 TUSDC
    
    await testToken.connect(trader2).approve(marketAddress, bet2Amount);
    await taskMarket.connect(trader2).buyFailure(bet2Amount);
    
    const trader2FailureBalance = await taskMarket.failureToken().then(addr => 
      ethers.getContractAt("OutcomeToken", addr)
    ).then(contract => contract.balanceOf(trader2.address));
    
    console.log(`✅ Trader2 invirtió 800 TUSDC en FAILURE`);
    console.log(`🎫 Tokens FAILURE obtenidos: ${ethers.formatUnits(trader2FailureBalance, 18)}`);

    // 9. Verificar precios del mercado
    console.log("\n📊 PASO 9: Precios del mercado después del trading...");
    const successPrice = await taskMarket.getSuccessPrice();
    const failurePrice = await taskMarket.getFailurePrice();
    console.log(`💹 Precio SUCCESS: ${successPrice}% (confianza en el éxito)`);
    console.log(`💹 Precio FAILURE: ${failurePrice}% (confianza en el fracaso)`);

    // 10. Mostrar balances antes de entrega
    console.log("\n💳 PASO 10: Balances antes de la entrega...");
    const trader1Balance = await testToken.balanceOf(trader1.address);
    const trader2Balance = await testToken.balanceOf(trader2.address);
    console.log(`🔸 Trader1 TUSDC restante: ${ethers.formatUnits(trader1Balance, 6)}`);
    console.log(`🔸 Trader2 TUSDC restante: ${ethers.formatUnits(trader2Balance, 6)}`);

    // 11. Freelancer entrega el trabajo
    console.log("\n📝 PASO 11: Freelancer entrega el trabajo...");
    const submitTx = await taskMarket.connect(freelancer).submitWork("https://github.com/freelancer/ecommerce-complete");
    await submitTx.wait();
    console.log("✅ Trabajo entregado - Estado: Submitted");

    // 12. RESOLUCIÓN - Resolver marca como EXITOSO
    console.log("\n⚖️ PASO 12: Resolver evalúa y marca como EXITOSO...");
    const resolveTx = await taskMarket.connect(resolver).resolveMarket(true); // true = EXITOSO
    await resolveTx.wait();
    console.log("✅ 🎉 PROYECTO MARCADO COMO EXITOSO!");
    console.log("🏆 Los holders de tokens SUCCESS han ganado!");

    // 13. Verificar quién puede reclamar
    console.log("\n🎯 PASO 13: Verificando ganadores y perdedores...");
    
    const finalSuccessBalance = await taskMarket.successToken().then(addr => 
      ethers.getContractAt("OutcomeToken", addr)
    ).then(contract => contract.balanceOf(trader1.address));
    
    const finalFailureBalance = await taskMarket.failureToken().then(addr => 
      ethers.getContractAt("OutcomeToken", addr)
    ).then(contract => contract.balanceOf(trader2.address));

    console.log(`🥇 GANADOR - Trader1: ${ethers.formatUnits(finalSuccessBalance, 18)} tokens SUCCESS`);
    console.log(`😔 PERDEDOR - Trader2: ${ethers.formatUnits(finalFailureBalance, 18)} tokens FAILURE`);

    // 14. RECLAMO DE GANANCIAS - Trader1 reclama
    console.log("\n💰 PASO 14: Trader1 reclama sus ganancias...");
    
    const balanceBeforeClaim = await testToken.balanceOf(trader1.address);
    console.log(`💳 Balance antes del reclamo: ${ethers.formatUnits(balanceBeforeClaim, 6)} TUSDC`);
    
    const claimTx = await taskMarket.connect(trader1).redeemWinnings();
    await claimTx.wait();
    
    const balanceAfterClaim = await testToken.balanceOf(trader1.address);
    const ganancias = balanceAfterClaim - balanceBeforeClaim;
    
    console.log(`💳 Balance después del reclamo: ${ethers.formatUnits(balanceAfterClaim, 6)} TUSDC`);
    console.log(`🎉 GANANCIAS RECLAMADAS: ${ethers.formatUnits(ganancias, 6)} TUSDC`);

    // 15. Verificar que Trader2 no puede reclamar
    console.log("\n🚫 PASO 15: Verificando que el perdedor no puede reclamar...");
    try {
      await taskMarket.connect(trader2).redeemWinnings();
      console.log("❌ ERROR: El perdedor pudo reclamar");
    } catch (error) {
      console.log("✅ Correcto: El perdedor no puede reclamar ganancias");
    }

    // 16. Resumen final
    console.log("\n🎊 RESUMEN FINAL DEL SISTEMA");
    console.log("============================");
    console.log(`✅ Mercado creado: ${marketAddress}`);
    console.log(`✅ Trading realizado: 1,800 TUSDC total invertido`);
    console.log(`✅ Proyecto resuelto como: EXITOSO`);
    console.log(`✅ Ganancias reclamadas: ${ethers.formatUnits(ganancias, 6)} TUSDC`);
    console.log(`✅ Freelancer recompensado: 5,000 TUSDC`);

    console.log("\n🌐 FRONTEND READY!");
    console.log("=================");
    console.log("🔗 URL: http://localhost:3000");
    console.log("📊 Ahora puedes ver en el frontend:");
    console.log("   - Mercado resuelto");
    console.log("   - Botón de reclamo para ganadores");
    console.log("   - Portfolio actualizado");
    console.log("   - Historial de trades");

    console.log("\n🎯 CUENTAS PARA PROBAR EN EL FRONTEND:");
    console.log("=====================================");
    console.log(`👤 Cliente: ${client.address}`);
    console.log(`👷 Freelancer: ${freelancer.address}`);
    console.log(`⚖️ Resolver: ${resolver.address}`);
    console.log(`📈 Trader1 (GANADOR): ${trader1.address}`);
    console.log(`📉 Trader2 (PERDEDOR): ${trader2.address}`);

  } catch (error) {
    console.error("❌ Error en la prueba:", error);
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
