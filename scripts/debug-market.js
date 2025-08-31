const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 Debuggeando mercado...");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  // Direcciones de contratos desplegados
  const MARKET_FACTORY_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const TUSDC_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

  // Obtener contratos
  const marketFactory = await ethers.getContractAt("MarketFactory", MARKET_FACTORY_ADDRESS);
  const tusdc = await ethers.getContractAt("TestERC20", TUSDC_ADDRESS);

  // Obtener información del mercado
  const marketCount = await marketFactory.marketCount();
  console.log(`📈 Total mercados: ${marketCount}`);
  
    for (let i = 0; i < marketCount; i++) {
    const marketInfo = await marketFactory.getMarketInfo(i);
    console.log(`🏪 Mercado ${i} encontrado:`, {
      description: marketInfo.description,
      address: marketInfo.marketAddress,
      rewardAmount: ethers.formatUnits(marketInfo.rewardAmount, 6),
      client: marketInfo.client
    });

    const taskMarket = await ethers.getContractAt("TaskMarket", marketInfo.marketAddress);
    
    // Verificar estado del mercado
    const state = await taskMarket.currentState();
    console.log(`🔄 Estado del mercado: ${state}`);
    
    // Verificar si está fondeado
    const contractBalance = await tusdc.balanceOf(marketInfo.marketAddress);
    console.log(`💰 Balance del contrato: ${ethers.formatUnits(contractBalance, 6)} TUSDC`);
    
    // Verificar pools
    const successPool = await taskMarket.successPool();
    const failurePool = await taskMarket.failurePool();
    console.log(`📊 Success Pool: ${ethers.formatUnits(successPool, 6)} TUSDC`);
    console.log(`📊 Failure Pool: ${ethers.formatUnits(failurePool, 6)} TUSDC`);
    
    // Verificar freelancer
    const freelancerAddress = await taskMarket.freelancer();
    console.log(`👨‍💻 Freelancer: ${freelancerAddress}`);
    
    // Verificar balances de las cuentas
    console.log("\n💰 Balances de cuentas:");
    console.log(`   Client: ${ethers.formatUnits(await tusdc.balanceOf(client.address), 6)} TUSDC`);
    console.log(`   Freelancer: ${ethers.formatUnits(await tusdc.balanceOf(freelancer.address), 6)} TUSDC`);
    console.log(`   Trader1: ${ethers.formatUnits(await tusdc.balanceOf(trader1.address), 6)} TUSDC`);
    console.log(`   Trader2: ${ethers.formatUnits(await tusdc.balanceOf(trader2.address), 6)} TUSDC`);
    
    // Verificar allowance
    const clientAllowance = await tusdc.allowance(client.address, marketInfo.marketAddress);
    console.log(`🔐 Client allowance: ${ethers.formatUnits(clientAllowance, 6)} TUSDC`);
    
    // Verificar precios
    const successPrice = await taskMarket.getSuccessPrice();
    const failurePrice = await taskMarket.getFailurePrice();
    console.log(`📈 Precios: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
    console.log("---");
  }
  
  if (marketCount === 0) {
    console.log("❌ No se encontraron mercados");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
