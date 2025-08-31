const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 DEBUGGEO DEL MERCADO 4 - Prueba de P&L - Desarrollo de API");
  console.log("===============================================================");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  // Dirección del Mercado 4
  const marketAddress = "0x603E1BD79259EbcbAaeD0c83eeC09cA0B89a5bcC";
  
  // Conectar al contrato del mercado
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const taskMarket = TaskMarket.attach(marketAddress);
  
  try {
    // 1. Verificar estado del mercado
    const state = await taskMarket.currentState();
    const wasSuccessful = await taskMarket.wasSuccessful();
    const rewardAmount = await taskMarket.rewardAmount();
    
    console.log(`📊 Estado del mercado: ${state}`);
    console.log(`🏆 Resultado: ${wasSuccessful ? 'EXITOSO ✅' : 'FALLIDO ❌'}`);
    console.log(`💰 Recompensa: ${ethers.formatUnits(rewardAmount, 6)} TUSDC`);
    
    // 2. Verificar tokens de resultado
    const successToken = await taskMarket.successToken();
    const failureToken = await taskMarket.failureToken();
    
    console.log(`📍 SUCCESS Token: ${successToken}`);
    console.log(`📍 FAILURE Token: ${failureToken}`);
    
    // 3. Verificar balances de Trader1
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);
    
    const successBalance = await SuccessTokenContract.balanceOf(trader1.address);
    const failureBalance = await FailureTokenContract.balanceOf(trader1.address);
    
    console.log(`\n👤 BALANCES DE TRADER1:`);
    console.log(`🎯 SUCCESS tokens: ${ethers.formatUnits(successBalance, 18)}`);
    console.log(`🎯 FAILURE tokens: ${ethers.formatUnits(failureBalance, 18)}`);
    
    // 4. Verificar si Trader1 puede reclamar ganancias
    if (state === 3) { // Resuelto
      if (wasSuccessful) {
        // Mercado exitoso - holders de SUCCESS tokens ganan
        if (successBalance > 0) {
          console.log(`\n🎉 ¡TRADER1 TIENE TOKENS GANADORES!`);
          console.log(`💰 Ganancias a reclamar: ${ethers.formatUnits(successBalance, 18)} tokens SUCCESS`);
          
          // Calcular valor en TUSDC
          const successValue = await taskMarket.calculateTokenSellPrice(successBalance, true);
          console.log(`💵 Valor en TUSDC: ${ethers.formatUnits(successValue, 6)} TUSDC`);
        } else {
          console.log(`\n😔 Trader1 no tiene tokens SUCCESS para reclamar ganancias`);
          console.log(`🤔 Posiblemente vendió sus tokens antes de la resolución`);
        }
      } else {
        // Mercado fallido - holders de FAILURE tokens ganan
        if (failureBalance > 0) {
          console.log(`\n🎉 ¡TRADER1 TIENE TOKENS GANADORES!`);
          console.log(`💰 Ganancias a reclamar: ${ethers.formatUnits(failureBalance, 18)} tokens FAILURE`);
          
          // Calcular valor en TUSDC
          const failureValue = await taskMarket.calculateTokenSellPrice(failureBalance, false);
          console.log(`💵 Valor en TUSDC: ${ethers.formatUnits(failureValue, 6)} TUSDC`);
        } else {
          console.log(`\n😔 Trader1 no tiene tokens FAILURE para reclamar ganancias`);
        }
      }
    }
    
    // 5. Verificar balances de otras cuentas
    console.log(`\n👥 BALANCES DE OTRAS CUENTAS:`);
    
    const accounts = [
      { name: "Client", address: client.address },
      { name: "Freelancer", address: freelancer.address },
      { name: "Resolver", address: resolver.address }
    ];
    
    for (const account of accounts) {
      const accSuccessBalance = await SuccessTokenContract.balanceOf(account.address);
      const accFailureBalance = await FailureTokenContract.balanceOf(account.address);
      
      if (accSuccessBalance > 0 || accFailureBalance > 0) {
        console.log(`\n${account.name} (${account.address.slice(0, 6)}...${account.address.slice(-4)}):`);
        console.log(`  🎯 SUCCESS: ${ethers.formatUnits(accSuccessBalance, 18)}`);
        console.log(`  🎯 FAILURE: ${ethers.formatUnits(accFailureBalance, 18)}`);
        
        if (state === 3) {
          if (wasSuccessful && accSuccessBalance > 0) {
            const successValue = await taskMarket.calculateTokenSellPrice(accSuccessBalance, true);
            console.log(`  💰 Ganancias SUCCESS: ${ethers.formatUnits(successValue, 6)} TUSDC`);
          } else if (!wasSuccessful && accFailureBalance > 0) {
            const failureValue = await taskMarket.calculateTokenSellPrice(accFailureBalance, false);
            console.log(`  💰 Ganancias FAILURE: ${ethers.formatUnits(failureValue, 6)} TUSDC`);
          }
        }
      }
    }
    
    // 6. Verificar si hay tokens en el contrato del mercado
    const marketSuccessBalance = await SuccessTokenContract.balanceOf(marketAddress);
    const marketFailureBalance = await FailureTokenContract.balanceOf(marketAddress);
    
    console.log(`\n📦 TOKENS EN EL CONTRATO DEL MERCADO:`);
    console.log(`🎯 SUCCESS: ${ethers.formatUnits(marketSuccessBalance, 18)}`);
    console.log(`🎯 FAILURE: ${ethers.formatUnits(marketFailureBalance, 18)}`);
    
    // 7. Verificar si el freelancer puede reclamar la recompensa
    const freelancerCanClaim = await taskMarket.canFreelancerClaimReward();
    console.log(`\n👷 ¿Puede el freelancer reclamar recompensa? ${freelancerCanClaim ? 'SÍ ✅' : 'NO ❌'}`);
    
  } catch (error) {
    console.error("❌ Error debuggeando mercado:", error);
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

