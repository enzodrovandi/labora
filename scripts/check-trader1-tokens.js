const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

// Trader1 address
const TRADER1_ADDRESS = "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65";

async function main() {
  console.log("🔍 VERIFICANDO TOKENS DE RESULTADO PARA TRADER1");
  console.log("================================================");
  console.log(`👤 Trader1: ${TRADER1_ADDRESS}`);
  
  // Conectar a contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const OutcomeToken = await ethers.getContractFactory("OutcomeToken");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  // Verificar balance TUSDC
  const tuscBalance = await testToken.balanceOf(TRADER1_ADDRESS);
  console.log(`💰 Balance TUSDC: ${ethers.formatUnits(tuscBalance, 6)} TUSDC\n`);

  // Obtener total de mercados
  const marketCount = await marketFactory.marketCount();
  console.log(`📊 Total de mercados: ${marketCount}\n`);

  let totalClaimableWinnings = 0;

  for (let i = 0; i < marketCount; i++) {
    console.log(`📦 MERCADO ${i}:`);
    
    try {
      const marketInfo = await marketFactory.getMarketInfo(i);
      const taskMarket = TaskMarket.attach(marketInfo.marketAddress);
      
      const currentState = await taskMarket.currentState();
      const stateNames = ["Created", "Funded", "InProgress", "Resolved"];
      
      console.log(`   📍 Dirección: ${marketInfo.marketAddress}`);
      console.log(`   📝 Descripción: ${marketInfo.description}`);
      console.log(`   🏆 Recompensa: ${ethers.formatUnits(marketInfo.rewardAmount, 6)} TUSDC`);
      console.log(`   📊 Estado: ${currentState} (${stateNames[currentState] || 'Unknown'})`);
      
      if (currentState >= 1) { // Funded or later
        // Obtener direcciones de tokens de resultado
        const successTokenAddress = await taskMarket.successToken();
        const failureTokenAddress = await taskMarket.failureToken();
        
        const successToken = OutcomeToken.attach(successTokenAddress);
        const failureToken = OutcomeToken.attach(failureTokenAddress);
        
        const successBalance = await successToken.balanceOf(TRADER1_ADDRESS);
        const failureBalance = await failureToken.balanceOf(TRADER1_ADDRESS);
        
        console.log(`   🎯 SUCCESS tokens: ${ethers.formatEther(successBalance)}`);
        console.log(`   🎯 FAILURE tokens: ${ethers.formatEther(failureBalance)}`);
        
        if (currentState === 3) { // Resolved
          const wasSuccessful = await taskMarket.wasSuccessful();
          console.log(`   ✅ Resultado: ${wasSuccessful ? 'EXITOSO' : 'FALLIDO'}`);
          
          // Calcular ganancias reclamables
          let claimableWinnings = 0;
          if (wasSuccessful && successBalance > 0) {
            claimableWinnings = Number(ethers.formatEther(successBalance));
            console.log(`   💰 GANANCIAS RECLAMABLES: ${claimableWinnings.toFixed(6)} tokens SUCCESS`);
          } else if (!wasSuccessful && failureBalance > 0) {
            claimableWinnings = Number(ethers.formatEther(failureBalance));
            console.log(`   💰 GANANCIAS RECLAMABLES: ${claimableWinnings.toFixed(6)} tokens FAILURE`);
          } else {
            console.log(`   💰 GANANCIAS RECLAMABLES: 0 (sin tokens ganadores)`);
          }
          
          totalClaimableWinnings += claimableWinnings;
        }
      }
      
      console.log(""); // Línea en blanco
      
    } catch (error) {
      console.log(`   ❌ Error procesando mercado ${i}: ${error.message}\n`);
    }
  }

  console.log("🎊 RESUMEN PARA TRADER1:");
  console.log("========================");
  console.log(`💰 Balance TUSDC: ${ethers.formatUnits(tuscBalance, 6)} TUSDC`);
  console.log(`🏆 Total ganancias reclamables: ${totalClaimableWinnings.toFixed(6)} tokens`);
  
  if (totalClaimableWinnings > 0) {
    console.log(`\n✅ ¡TRADER1 TIENE GANANCIAS SIN RECLAMAR!`);
    console.log(`🎯 El frontend debería mostrar: ${totalClaimableWinnings.toFixed(2)} en "Ganancias Reclamables"`);
  } else {
    console.log(`\n❌ No hay ganancias reclamables para Trader1`);
    console.log(`🤔 Esto podría significar:`);
    console.log(`   - Ya reclamó todas las ganancias`);
    console.log(`   - No apostó en mercados ganadores`);
    console.log(`   - Los mercados aún no están resueltos`);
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
