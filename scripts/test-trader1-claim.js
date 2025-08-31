const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

const TRADER1_ADDRESS = "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65";
const TRADER1_PRIVATE_KEY = "0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a";

async function main() {
  console.log("💰 PRUEBA DE RECLAMO PARA TRADER1");
  console.log("=================================");
  
  const [deployer] = await ethers.getSigners();
  
  // Crear wallet para Trader1
  const trader1Wallet = new ethers.Wallet(TRADER1_PRIVATE_KEY, deployer.provider);
  console.log(`👤 Trader1: ${trader1Wallet.address}`);
  
  // Conectar a contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  // Balance inicial
  const initialBalance = await testToken.balanceOf(TRADER1_ADDRESS);
  console.log(`💰 Balance inicial: ${ethers.formatUnits(initialBalance, 6)} TUSDC\n`);

  // Buscar mercados resueltos donde Trader1 tenga tokens ganadores
  const marketCount = await marketFactory.marketCount();
  
  for (let i = 0; i < marketCount; i++) {
    try {
      const marketInfo = await marketFactory.getMarketInfo(i);
      const taskMarket = TaskMarket.attach(marketInfo.marketAddress);
      
      const currentState = await taskMarket.currentState();
      
      if (currentState === 3) { // Resolved
        console.log(`📦 MERCADO ${i} (${marketInfo.marketAddress}):`);
        console.log(`   📝 ${marketInfo.description}`);
        
        const wasSuccessful = await taskMarket.wasSuccessful();
        console.log(`   ✅ Resultado: ${wasSuccessful ? 'EXITOSO' : 'FALLIDO'}`);
        
        // Obtener tokens de resultado
        const successTokenAddress = await taskMarket.successToken();
        const failureTokenAddress = await taskMarket.failureToken();
        
        const OutcomeToken = await ethers.getContractFactory("OutcomeToken");
        const successToken = OutcomeToken.attach(successTokenAddress);
        const failureToken = OutcomeToken.attach(failureTokenAddress);
        
        const successBalance = await successToken.balanceOf(TRADER1_ADDRESS);
        const failureBalance = await failureToken.balanceOf(TRADER1_ADDRESS);
        
        console.log(`   🎯 SUCCESS tokens: ${ethers.formatEther(successBalance)}`);
        console.log(`   🎯 FAILURE tokens: ${ethers.formatEther(failureBalance)}`);
        
        // Verificar si puede reclamar
        const hasWinningTokens = (wasSuccessful && successBalance > 0) || (!wasSuccessful && failureBalance > 0);
        
        if (hasWinningTokens) {
          console.log(`   💰 ¡PUEDE RECLAMAR GANANCIAS!`);
          
          try {
            // Intentar reclamar
            const tx = await taskMarket.connect(trader1Wallet).redeemWinnings();
            const receipt = await tx.wait();
            
            console.log(`   ✅ Reclamo exitoso! Tx: ${tx.hash}`);
            
            // Verificar balance después del reclamo
            const newBalance = await testToken.balanceOf(TRADER1_ADDRESS);
            const difference = newBalance - initialBalance;
            
            console.log(`   🎉 GANANCIAS RECLAMADAS: ${ethers.formatUnits(difference, 6)} TUSDC`);
            
          } catch (error) {
            console.log(`   ❌ Error al reclamar: ${error.message}`);
          }
        } else {
          console.log(`   ❌ Sin tokens ganadores`);
        }
        
        console.log(""); // Línea en blanco
      }
      
    } catch (error) {
      console.log(`❌ Error procesando mercado ${i}: ${error.message}\n`);
    }
  }

  // Balance final
  const finalBalance = await testToken.balanceOf(TRADER1_ADDRESS);
  const totalGained = finalBalance - initialBalance;
  
  console.log("🎊 RESUMEN:");
  console.log("===========");
  console.log(`💰 Balance inicial: ${ethers.formatUnits(initialBalance, 6)} TUSDC`);
  console.log(`💰 Balance final: ${ethers.formatUnits(finalBalance, 6)} TUSDC`);
  console.log(`🏆 Total ganado: ${ethers.formatUnits(totalGained, 6)} TUSDC`);
  
  if (totalGained > 0) {
    console.log(`\n✅ ¡TRADER1 RECLAMÓ GANANCIAS EXITOSAMENTE!`);
  } else {
    console.log(`\n❌ No se reclamaron ganancias`);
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
