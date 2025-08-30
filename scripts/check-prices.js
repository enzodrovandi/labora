const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("🔍 Verificando precios de mercados...");
  
  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);

  try {
    // Obtener información de todos los mercados
    const marketCount = await marketFactory.marketCount();
    console.log(`📊 Total de mercados: ${marketCount}`);
    
    for (let i = 0; i < marketCount; i++) {
      const marketInfo = await marketFactory.getMarketInfo(i);
      const taskMarket = TaskMarket.attach(marketInfo.marketAddress);
      
      console.log(`\n📦 Mercado ${i}:`);
      console.log(`   Descripción: ${marketInfo.description}`);
      console.log(`   Dirección: ${marketInfo.marketAddress}`);
      console.log(`   Cliente: ${marketInfo.client}`);
      console.log(`   Recompensa: ${ethers.formatUnits(marketInfo.rewardAmount, 6)} TUSDC`);
      
      // Obtener estado del mercado
      const currentState = await taskMarket.currentState();
      const states = ['Abierto', 'En Progreso', 'Entregado', 'Resuelto'];
      console.log(`   Estado: ${states[currentState]} (${currentState})`);
      
      if (currentState == 1) { // En Progreso - puede tener trading
        console.log(`   🔥 MERCADO ACTIVO PARA TRADING`);
        
        // Obtener pools internos del AMM
        const successPool = await taskMarket.successPool();
        const failurePool = await taskMarket.failurePool();
        
        console.log(`   💰 Pool SUCCESS: ${ethers.formatEther(successPool)} tokens`);
        console.log(`   💰 Pool FAILURE: ${ethers.formatEther(failurePool)} tokens`);
        
        // Calcular precios manualmente
        const totalPool = successPool + failurePool;
        const successPercentage = totalPool > 0 ? Number(successPool * 100n / totalPool) : 50;
        const failurePercentage = totalPool > 0 ? Number(failurePool * 100n / totalPool) : 50;
        
        console.log(`   📈 Precio SUCCESS calculado: ${successPercentage}%`);
        console.log(`   📉 Precio FAILURE calculado: ${failurePercentage}%`);
        
        // Obtener precios de las funciones del contrato
        const contractSuccessPrice = await taskMarket.getSuccessPrice();
        const contractFailurePrice = await taskMarket.getFailurePrice();
        
        console.log(`   📊 Precio SUCCESS del contrato: ${contractSuccessPrice}%`);
        console.log(`   📊 Precio FAILURE del contrato: ${contractFailurePrice}%`);
        
        // Verificar si hay diferencias
        if (successPercentage !== Number(contractSuccessPrice)) {
          console.log(`   ⚠️  DISCREPANCIA en precio SUCCESS!`);
        }
        if (failurePercentage !== Number(contractFailurePrice)) {
          console.log(`   ⚠️  DISCREPANCIA en precio FAILURE!`);
        }
        
        if (successPercentage === 50 && failurePercentage === 50) {
          console.log(`   🤔 Los precios siguen en 50/50 - posible problema en AMM`);
        } else {
          console.log(`   ✅ Los precios han cambiado correctamente`);
        }
      }
    }
    
  } catch (error) {
    console.error("❌ Error verificando precios:", error);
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
