const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Preparando mercado con datos de prueba...");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("📝 Usando cuenta:", deployer.address);

  // Direcciones de contratos desplegados
  const MARKET_FACTORY_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const TUSDC_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

  // Obtener contratos
  const marketFactory = await ethers.getContractAt("MarketFactory", MARKET_FACTORY_ADDRESS);
  const tusdc = await ethers.getContractAt("TestERC20", TUSDC_ADDRESS);

  console.log("✅ Contratos obtenidos");

  // 1. Mint tokens de prueba para todas las cuentas
  console.log("💰 Minting tokens de prueba...");
  
  const mintAmount = ethers.parseUnits("10000", 6); // 10,000 TUSDC
  
  await tusdc.mint(client.address, mintAmount);
  await tusdc.mint(freelancer.address, mintAmount);
  await tusdc.mint(resolver.address, mintAmount);
  await tusdc.mint(trader1.address, mintAmount);
  await tusdc.mint(trader2.address, mintAmount);
  
  console.log("✅ Tokens minted para todas las cuentas");

  // 2. Obtener información del mercado existente
  console.log("📊 Obteniendo información del mercado...");
  
  const marketCount = await marketFactory.marketCount();
  console.log(`📈 Total mercados: ${marketCount}`);
  
  if (marketCount > 0) {
    const marketInfo = await marketFactory.getMarketInfo(0);
    console.log("🏪 Mercado encontrado:", {
      description: marketInfo.description,
      address: marketInfo.marketAddress,
      rewardAmount: ethers.formatUnits(marketInfo.rewardAmount, 6)
    });

    // 3. Verificar estado del mercado
    console.log("🔍 Verificando estado del mercado...");
    
    const taskMarket = await ethers.getContractAt("TaskMarket", marketInfo.marketAddress);
    const state = await taskMarket.currentState();
    const contractBalance = await tusdc.balanceOf(marketInfo.marketAddress);
    
    console.log(`   - Estado: ${state}`);
    console.log(`   - Balance del contrato: ${ethers.formatUnits(contractBalance, 6)} TUSDC`);
    
    if (state === 0 && contractBalance === 0n) {
      console.log("💸 Fondeando mercado...");
      
      // Aprobar tokens
      await tusdc.connect(client).approve(marketInfo.marketAddress, marketInfo.rewardAmount);
      
      // Fondear mercado
      await taskMarket.connect(client).fundMarket();
      
      console.log("✅ Mercado fondeado exitosamente");
    } else {
      console.log("✅ Mercado ya está fondeado");
    }

    // 4. Verificar si freelancer ya aceptó la tarea
    console.log("👨‍💻 Verificando freelancer...");
    
    const freelancerAddress = await taskMarket.freelancer();
    console.log(`   - Freelancer actual: ${freelancerAddress}`);
    
    if (freelancerAddress === "0x0000000000000000000000000000000000000000") {
      console.log("👨‍💻 Aceptando tarea...");
      await taskMarket.connect(freelancer).acceptTask();
      console.log("✅ Tarea aceptada por freelancer");
    } else {
      console.log("✅ Tarea ya fue aceptada por freelancer");
    }

    // 5. Realizar algunas compras de prueba (como trader)
    console.log("📈 Realizando compras de prueba...");
    
    const tradeAmount = ethers.parseUnits("100", 6); // 100 TUSDC
    
    // Aprobar tokens para trading
    await tusdc.connect(trader1).approve(marketInfo.marketAddress, tradeAmount);
    await tusdc.connect(trader2).approve(marketInfo.marketAddress, tradeAmount);
    
    // Trader 1 compra SUCCESS
    await taskMarket.connect(trader1).buySuccess(tradeAmount);
    console.log("✅ Trader 1 compró SUCCESS tokens");
    
    // Trader 2 compra FAILURE
    await taskMarket.connect(trader2).buyFailure(tradeAmount);
    console.log("✅ Trader 2 compró FAILURE tokens");

    // 6. Mostrar estado final
    console.log("\n🎉 Estado final del mercado:");
    
    const successPrice = await taskMarket.getSuccessPrice();
    const failurePrice = await taskMarket.getFailurePrice();
    const finalState = await taskMarket.currentState();
    
    console.log(`   - Estado: ${finalState}`);
    console.log(`   - Precio SUCCESS: ${successPrice}%`);
    console.log(`   - Precio FAILURE: ${failurePrice}%`);
    
    // Verificar balances de tokens
    const successToken = await taskMarket.successToken();
    const failureToken = await taskMarket.failureToken();
    
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);
    
    const trader1SuccessBalance = await SuccessTokenContract.balanceOf(trader1.address);
    const trader2FailureBalance = await FailureTokenContract.balanceOf(trader2.address);
    
    console.log(`   - Trader 1 SUCCESS tokens: ${ethers.formatUnits(trader1SuccessBalance, 18)}`);
    console.log(`   - Trader 2 FAILURE tokens: ${ethers.formatUnits(trader2FailureBalance, 18)}`);

  } else {
    console.log("❌ No se encontraron mercados");
  }

  console.log("\n🎯 Preparación completada exitosamente!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
