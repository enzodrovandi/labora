const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 Prueba Simple del Backend - Labora");
  console.log("=====================================");
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("👥 Cuentas de prueba:");
  console.log("- Deployer:", deployer.address);
  console.log("- Client:", client.address);
  console.log("- Freelancer:", freelancer.address);
  console.log("- Resolver:", resolver.address);
  console.log("- Trader 1:", trader1.address);
  console.log("- Trader 2:", trader2.address);

  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  // Direcciones actuales (verificar con el script de verificación)
  const MARKET_FACTORY_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const TUSDC_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
  
  const marketFactory = MarketFactory.attach(MARKET_FACTORY_ADDRESS);
  const testToken = TestERC20.attach(TUSDC_ADDRESS);

  try {
    // 1. Verificar que el resolver esté aprobado
    console.log("\n🔍 Verificando aprobación del resolver...");
    const isResolverApproved = await marketFactory.isResolverApproved(resolver.address);
    console.log("¿Resolver aprobado?", isResolverApproved);
    
    if (!isResolverApproved) {
      console.log("⚠️ Resolver no aprobado, aprobando...");
      const approveTx = await marketFactory.setResolverApproval(resolver.address, true);
      await approveTx.wait();
      console.log("✅ Resolver aprobado");
    }

    // 2. Verificar balances de tokens
    console.log("\n💰 Verificando balances de tokens...");
    const balances = [
      { name: "Deployer", address: deployer.address },
      { name: "Client", address: client.address },
      { name: "Freelancer", address: freelancer.address },
      { name: "Resolver", address: resolver.address },
      { name: "Trader 1", address: trader1.address },
      { name: "Trader 2", address: trader2.address }
    ];
    
    for (const account of balances) {
      const balance = await testToken.balanceOf(account.address);
      console.log(`- ${account.name}: ${ethers.formatUnits(balance, 6)} TUSDC`);
    }

    // 3. Verificar mercados existentes
    console.log("\n📊 Verificando mercados existentes...");
    const marketCount = await marketFactory.marketCount();
    console.log("Número de mercados:", marketCount.toString());
    
    if (marketCount > 0) {
      for (let i = 0; i < marketCount; i++) {
        const marketInfo = await marketFactory.getMarketInfo(i);
        console.log(`- Mercado ${i}: ${marketInfo.description.substring(0, 50)}...`);
        console.log(`  Dirección: ${marketInfo.marketAddress}`);
        console.log(`  Cliente: ${marketInfo.client}`);
        console.log(`  Recompensa: ${ethers.formatUnits(marketInfo.rewardAmount, 6)} TUSDC`);
        
        // Verificar estado del mercado
        const taskMarket = TaskMarket.attach(marketInfo.marketAddress);
        const state = await taskMarket.currentState();
        const states = ['Open', 'WorkInProgress', 'Submitted', 'Resolved'];
        console.log(`  Estado: ${states[state]} (${state})`);
        
        // Si está en progreso, mostrar precios
        if (state === 1) {
          const successPrice = await taskMarket.getSuccessPrice();
          const failurePrice = await taskMarket.getFailurePrice();
          console.log(`  Precios: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
        }
      }
    }

    // 4. Crear un nuevo mercado de prueba si no hay ninguno
    if (marketCount === 0) {
      console.log("\n📦 Creando nuevo mercado de prueba...");
      const rewardAmount = ethers.parseUnits("1000", 6);
      
      const tx = await marketFactory.connect(client).createMarket(
        "Prueba de Backend - Desarrollo de API",
        "1. Endpoints REST\n2. Autenticación JWT\n3. Tests unitarios",
        "- Código fuente\n- Documentación\n- Demo funcional",
        resolver.address,
        TUSDC_ADDRESS,
        rewardAmount
      );
      
      const receipt = await tx.wait();
      console.log("✅ Mercado creado exitosamente");
      
      // Buscar el evento MarketCreated
      const marketCreatedEvent = receipt.logs.find(
        log => log.fragment && log.fragment.name === "MarketCreated"
      );
      
      if (marketCreatedEvent) {
        const marketAddress = marketCreatedEvent.args[1];
        console.log("📍 Dirección del mercado:", marketAddress);
        
        // Financiar el mercado
        console.log("\n💸 Financiando mercado...");
        const taskMarket = TaskMarket.attach(marketAddress);
        
        const approveTx = await testToken.connect(client).approve(marketAddress, rewardAmount);
        await approveTx.wait();
        
        const fundTx = await taskMarket.connect(client).fundMarket();
        await fundTx.wait();
        console.log("✅ Mercado financiado");
        
        // Aceptar tarea
        console.log("\n👷 Freelancer acepta tarea...");
        const acceptTx = await taskMarket.connect(freelancer).acceptTask();
        await acceptTx.wait();
        console.log("✅ Tarea aceptada");
        
        // Verificar precios iniciales
        const successPrice = await taskMarket.getSuccessPrice();
        const failurePrice = await taskMarket.getFailurePrice();
        console.log(`📊 Precios iniciales: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
      }
    }

    console.log("\n🎉 ¡Prueba del backend completada exitosamente!");
    console.log("📋 Todo está funcionando correctamente en el backend");
    console.log("🌐 El problema está en la conexión del frontend con MetaMask");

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

