const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("🎯 Probando Escenario Específico del Usuario");
  console.log("===========================================");
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("👥 Participantes:");
  console.log("- Deployer:", deployer.address);
  console.log("- Client:", client.address);
  console.log("- Freelancer:", freelancer.address);
  console.log("- Resolver:", resolver.address);

  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // 1. Buscar el mercado "Desarrollar frontend para Labora"
    console.log("\n🔍 Buscando mercado 'Desarrollar frontend para Labora'...");
    const marketCount = await marketFactory.marketCount();
    console.log(`📊 Total de mercados: ${marketCount}`);
    
    let targetMarket = null;
    for (let i = 0; i < marketCount; i++) {
      const marketInfo = await marketFactory.getMarketInfo(i);
      console.log(`Mercado ${i}: ${marketInfo.description}`);
      
      if (marketInfo.description.includes("frontend") || marketInfo.description.includes("ejemplo")) {
        targetMarket = {
          id: i,
          address: marketInfo.marketAddress,
          description: marketInfo.description
        };
        break;
      }
    }

    if (!targetMarket) {
      console.log("❌ No se encontró el mercado objetivo");
      return;
    }

    console.log(`✅ Mercado encontrado: ${targetMarket.description}`);
    console.log(`📍 Dirección: ${targetMarket.address}`);

    const taskMarket = TaskMarket.attach(targetMarket.address);

    // 2. Verificar estado del mercado
    const state = await taskMarket.currentState();
    console.log(`📊 Estado del mercado: ${state} (0=Open, 1=WorkInProgress, 2=Submitted, 3=Resolved)`);

    if (state === 0) {
      // 3. Freelancer acepta la tarea
      console.log("\n👷 Freelancer acepta la tarea...");
      const acceptTx = await taskMarket.connect(freelancer).acceptTask();
      await acceptTx.wait();
      console.log("✅ Tarea aceptada");
    }

    // 4. Cliente compra SUCCESS
    console.log("\n💰 Cliente compra 1000 TUSDC en SUCCESS...");
    const clientAmount = ethers.parseUnits("1000", 6);
    
    // Verificar balance del cliente
    const clientBalance = await testToken.balanceOf(client.address);
    console.log(`💵 Balance cliente: ${ethers.formatUnits(clientBalance, 6)} TUSDC`);
    
    let approveTx = await testToken.connect(client).approve(targetMarket.address, clientAmount);
    await approveTx.wait();
    
    const buySuccessTx = await taskMarket.connect(client).buySuccess(clientAmount);
    await buySuccessTx.wait();
    console.log("✅ Cliente compró SUCCESS");

    // Verificar precios después
    let successPrice = await taskMarket.getSuccessPrice();
    let failurePrice = await taskMarket.getFailurePrice();
    console.log(`📊 Precios después de compra CLIENT: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);

    // Verificar balance de tokens del cliente
    const successToken = await taskMarket.successToken();
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const clientSuccessBalance = await SuccessTokenContract.balanceOf(client.address);
    console.log(`🎯 Balance SUCCESS del cliente: ${ethers.formatUnits(clientSuccessBalance, 18)} tokens`);

    // 5. Deployer compra FAILURE
    console.log("\n💰 Deployer compra 800 TUSDC en FAILURE...");
    const deployerAmount = ethers.parseUnits("800", 6);
    
    approveTx = await testToken.connect(deployer).approve(targetMarket.address, deployerAmount);
    await approveTx.wait();
    
    const buyFailureTx = await taskMarket.connect(deployer).buyFailure(deployerAmount);
    await buyFailureTx.wait();
    console.log("✅ Deployer compró FAILURE");

    // Verificar precios después
    successPrice = await taskMarket.getSuccessPrice();
    failurePrice = await taskMarket.getFailurePrice();
    console.log(`📊 Precios después de compra DEPLOYER: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);

    // Verificar balance de tokens del deployer
    const failureToken = await taskMarket.failureToken();
    const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);
    const deployerFailureBalance = await FailureTokenContract.balanceOf(deployer.address);
    console.log(`🎯 Balance FAILURE del deployer: ${ethers.formatUnits(deployerFailureBalance, 18)} tokens`);

    // 6. Calcular valores de venta actuales para ambos
    console.log("\n📊 CALCULANDO P&L ACTUAL:");
    
    // Para el cliente (SUCCESS)
    if (clientSuccessBalance > 0) {
      const clientSellPrice = await taskMarket.calculateTokenSellPrice(clientSuccessBalance, true);
      const clientCurrentValue = ethers.formatUnits(clientSellPrice, 6);
      const clientPnL = Number(clientCurrentValue) - 1000; // Invirtió 1000
      console.log(`👤 CLIENTE - Invertido: 1000 TUSDC | Valor actual: ${clientCurrentValue} TUSDC | P&L: ${clientPnL >= 0 ? '+' : ''}${clientPnL.toFixed(2)} TUSDC`);
    }

    // Para el deployer (FAILURE)
    if (deployerFailureBalance > 0) {
      const deployerSellPrice = await taskMarket.calculateTokenSellPrice(deployerFailureBalance, false);
      const deployerCurrentValue = ethers.formatUnits(deployerSellPrice, 6);
      const deployerPnL = Number(deployerCurrentValue) - 800; // Invirtió 800
      console.log(`👤 DEPLOYER - Invertido: 800 TUSDC | Valor actual: ${deployerCurrentValue} TUSDC | P&L: ${deployerPnL >= 0 ? '+' : ''}${deployerPnL.toFixed(2)} TUSDC`);
    }

    console.log("\n🎉 ¡Escenario de prueba completado!");
    console.log("🔍 Ahora revisa el frontend para ver si los valores coinciden");
    console.log("📱 URL: http://localhost:3000");

  } catch (error) {
    console.error("❌ Error en el escenario:", error);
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

