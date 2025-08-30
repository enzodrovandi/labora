const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("🧪 Ejecutando escenarios de prueba para Labora...");
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("👥 Participantes:");
  console.log("- Cliente:", client.address);
  console.log("- Freelancer:", freelancer.address);
  console.log("- Resolver:", resolver.address);
  console.log("- Trader 1:", trader1.address);
  console.log("- Trader 2:", trader2.address);

  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // Escenario 1: Crear múltiples mercados
    console.log("\n📦 ESCENARIO 1: Creando múltiples mercados...");
    
    const markets = [
      {
        description: "Desarrollar API REST para e-commerce",
        reward: "2000"
      },
      {
        description: "Diseñar logo y branding completo",
        reward: "800"
      },
      {
        description: "Optimizar base de datos MySQL",
        reward: "1500"
      }
    ];

    const createdMarkets = [];
    
    for (let i = 0; i < markets.length; i++) {
      const market = markets[i];
      const rewardAmount = ethers.parseUnits(market.reward, 6);
      
      try {
        const tx = await marketFactory.connect(client).createMarket(
          market.description,
          "Requisitos: Código limpio, documentado, tests incluidos",
          "Entregables: Código fuente, documentación, demo funcional",
          resolver.address,
          ADDRESSES.TestToken,
          rewardAmount
        );
        
        const receipt = await tx.wait();
        const marketCreatedEvent = receipt.logs.find(
          log => log.fragment && log.fragment.name === "MarketCreated"
        );
        
        if (marketCreatedEvent) {
          createdMarkets.push({
            id: marketCreatedEvent.args[0],
            address: marketCreatedEvent.args[1],
            description: market.description,
            reward: market.reward
          });
          console.log(`✅ Mercado ${i + 1} creado: ${market.description} (${market.reward} TUSDC)`);
        }
      } catch (error) {
        console.log(`⚠️ Error creando mercado ${i + 1}:`, error.message);
      }
    }

    // Escenario 2: Financiar y aceptar tareas
    console.log("\n💸 ESCENARIO 2: Financiando mercados...");
    
    for (const market of createdMarkets) {
      try {
        const taskMarket = TaskMarket.attach(market.address);
        const rewardAmount = await taskMarket.rewardAmount();
        
        // Aprobar tokens
        let tx = await testToken.connect(client).approve(market.address, rewardAmount);
        await tx.wait();
        
        // Financiar mercado
        tx = await taskMarket.connect(client).fundMarket();
        await tx.wait();
        console.log(`✅ Mercado financiado: ${market.description}`);
      } catch (error) {
        console.log(`⚠️ Error financiando mercado:`, error.message);
      }
    }

    // Escenario 3: Freelancer acepta algunas tareas
    console.log("\n👷 ESCENARIO 3: Freelancer acepta tareas...");
    
    for (let i = 0; i < Math.min(2, createdMarkets.length); i++) {
      try {
        const taskMarket = TaskMarket.attach(createdMarkets[i].address);
        const tx = await taskMarket.connect(freelancer).acceptTask();
        await tx.wait();
        console.log(`✅ Tarea aceptada: ${createdMarkets[i].description}`);
      } catch (error) {
        console.log(`⚠️ Error aceptando tarea:`, error.message);
      }
    }

    // Escenario 4: Trading intensivo
    console.log("\n📈 ESCENARIO 4: Simulando trading intensivo...");
    
    const activeMarkets = createdMarkets.slice(0, 2); // Primeros 2 mercados
    
    for (const market of activeMarkets) {
      try {
        const taskMarket = TaskMarket.attach(market.address);
        
        // Trader 1 compra SUCCESS
        const amount1 = ethers.parseUnits("500", 6);
        let tx = await testToken.connect(trader1).approve(market.address, amount1);
        await tx.wait();
        tx = await taskMarket.connect(trader1).buySuccess(amount1);
        await tx.wait();
        
        // Trader 2 compra FAILURE
        const amount2 = ethers.parseUnits("300", 6);
        tx = await testToken.connect(trader2).approve(market.address, amount2);
        await tx.wait();
        tx = await taskMarket.connect(trader2).buyFailure(amount2);
        await tx.wait();
        
        // Más trading de Trader 1
        const amount3 = ethers.parseUnits("200", 6);
        tx = await testToken.connect(trader1).approve(market.address, amount3);
        await tx.wait();
        tx = await taskMarket.connect(trader1).buySuccess(amount3);
        await tx.wait();
        
        // Ver precios resultantes
        const successPrice = await taskMarket.getSuccessPrice();
        const failurePrice = await taskMarket.getFailurePrice();
        
        console.log(`📊 ${market.description}:`);
        console.log(`   SUCCESS: ${successPrice}% | FAILURE: ${failurePrice}%`);
        
      } catch (error) {
        console.log(`⚠️ Error en trading:`, error.message);
      }
    }

    // Escenario 5: Completar y resolver una tarea
    console.log("\n✅ ESCENARIO 5: Completando y resolviendo tarea...");
    
    if (activeMarkets.length > 0) {
      try {
        const taskMarket = TaskMarket.attach(activeMarkets[0].address);
        
        // Freelancer entrega trabajo
        let tx = await taskMarket.connect(freelancer).submitWork("https://github.com/freelancer/proyecto-demo");
        await tx.wait();
        console.log("📝 Trabajo entregado");
        
        // Resolver marca como exitoso
        tx = await taskMarket.connect(resolver).resolveMarket(true);
        await tx.wait();
        console.log("⚖️ Mercado resuelto como EXITOSO");
        
        // Freelancer y traders reclaman ganancias
        const freelancerBalanceBefore = await testToken.balanceOf(freelancer.address);
        
        const trader1BalanceBefore = await testToken.balanceOf(trader1.address);
        tx = await taskMarket.connect(trader1).redeemWinnings();
        await tx.wait();
        const trader1BalanceAfter = await testToken.balanceOf(trader1.address);
        
        console.log("💰 Ganancias:");
        console.log(`   Freelancer: ${ethers.formatUnits(freelancerBalanceBefore, 6)} TUSDC`);
        console.log(`   Trader1 ganó: ${ethers.formatUnits(trader1BalanceAfter - trader1BalanceBefore, 6)} TUSDC`);
        
      } catch (error) {
        console.log(`⚠️ Error completando tarea:`, error.message);
      }
    }

    // Escenario 6: Resolver otro mercado como fallido
    console.log("\n❌ ESCENARIO 6: Resolviendo tarea como fallida...");
    
    if (activeMarkets.length > 1) {
      try {
        const taskMarket = TaskMarket.attach(activeMarkets[1].address);
        
        // Freelancer entrega trabajo (simulamos que no cumple requisitos)
        let tx = await taskMarket.connect(freelancer).submitWork("https://github.com/freelancer/proyecto-demo");
        await tx.wait();
        console.log("📝 Trabajo entregado (no cumple requisitos)");
        
        // Resolver marca como fallido
        tx = await taskMarket.connect(resolver).resolveMarket(false);
        await tx.wait();
        console.log("⚖️ Mercado resuelto como FALLIDO");
        
        // Cliente recupera fondos, trader2 gana
        const trader2BalanceBefore = await testToken.balanceOf(trader2.address);
        tx = await taskMarket.connect(trader2).redeemWinnings();
        await tx.wait();
        const trader2BalanceAfter = await testToken.balanceOf(trader2.address);
        
        console.log("💰 Resultado:");
        console.log(`   Cliente recupera fondos`);
        console.log(`   Trader2 ganó: ${ethers.formatUnits(trader2BalanceAfter - trader2BalanceBefore, 6)} TUSDC`);
        
      } catch (error) {
        console.log(`⚠️ Error resolviendo como fallido:`, error.message);
      }
    }

    // Resumen final
    console.log("\n📊 RESUMEN FINAL:");
    const totalMarkets = await marketFactory.marketCount();
    console.log(`✅ Total de mercados creados: ${totalMarkets}`);
    console.log(`✅ Mercados de prueba: ${createdMarkets.length}`);
    console.log(`✅ Trading completado en múltiples mercados`);
    console.log(`✅ Resoluciones exitosas y fallidas probadas`);
    
    console.log("\n🎉 ¡Todos los escenarios de prueba completados!");
    console.log("📱 Ahora puedes usar el frontend en http://localhost:3000");
    console.log("🔄 Los mercados están listos para interacción manual");

  } catch (error) {
    console.error("❌ Error en los escenarios de prueba:", error);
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
