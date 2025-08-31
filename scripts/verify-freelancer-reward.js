const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 VERIFICACIÓN DE RECOMPENSA DEL FREELANCER");
  console.log("============================================");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver] = await ethers.getSigners();
  
  // Obtener contratos
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const testTokenAddress = "0x70e0bA845a1A0F2DA3359C97E0285013525FFC49";
  const testToken = TestERC20.attach(testTokenAddress);

  console.log("📝 Cuentas:");
  console.log(`- Client: ${client.address}`);
  console.log(`- Freelancer: ${freelancer.address}`);
  console.log(`- Resolver: ${resolver.address}`);

  // Verificar balances actuales
  console.log("\n💰 BALANCES ACTUALES:");
  console.log("=====================");
  
  const clientBalance = await testToken.balanceOf(client.address);
  const freelancerBalance = await testToken.balanceOf(freelancer.address);
  const resolverBalance = await testToken.balanceOf(resolver.address);
  
  console.log(`Cliente: ${ethers.formatUnits(clientBalance, 6)} TUSDC`);
  console.log(`Freelancer: ${ethers.formatUnits(freelancerBalance, 6)} TUSDC`);
  console.log(`Resolver: ${ethers.formatUnits(resolverBalance, 6)} TUSDC`);

  // Buscar mercados resueltos donde el freelancer participó
  console.log("\n🔍 BUSCANDO MERCADOS RESUELTOS:");
  console.log("===============================");

  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const marketFactoryAddress = "0x95401dc811bb5740090279Ba06cfA8fcF6113778";
  const marketFactory = MarketFactory.attach(marketFactoryAddress);

  const marketCount = await marketFactory.marketCount();
  console.log(`Total de mercados: ${marketCount}`);

  for (let i = 0; i < marketCount; i++) {
    try {
      const marketInfo = await marketFactory.getMarketInfo(i);
      const TaskMarket = await ethers.getContractFactory("TaskMarket");
      const taskMarket = TaskMarket.attach(marketInfo.marketAddress);

      const state = await taskMarket.currentState();
      const marketFreelancer = await taskMarket.freelancer();
      const wasSuccessful = await taskMarket.wasSuccessful();

      console.log(`\nMercado ${i}:`);
      console.log(`  Descripción: ${marketInfo.description}`);
      console.log(`  Estado: ${state}`);
      console.log(`  Freelancer: ${marketFreelancer}`);
      console.log(`  Fue exitoso: ${wasSuccessful}`);

      if (state === 3 && marketFreelancer.toLowerCase() === freelancer.address.toLowerCase()) {
        console.log(`  ✅ ESTE ES UN MERCADO RESUELTO DONDE EL FREELANCER PARTICIPÓ`);
        
        if (wasSuccessful) {
          console.log(`  ✅ EL PROYECTO FUE EXITOSO - EL FREELANCER DEBIÓ RECIBIR LA RECOMPENSA`);
          console.log(`  💰 Recompensa del proyecto: ${ethers.formatUnits(marketInfo.rewardAmount, 6)} TUSDC`);
        } else {
          console.log(`  ❌ EL PROYECTO FALLÓ - EL CLIENTE DEBIÓ RECIBIR LA RECOMPENSA DE VUELTA`);
        }
      }
    } catch (error) {
      console.log(`Error verificando mercado ${i}:`, error.message);
    }
  }

  console.log("\n🎯 CONCLUSIÓN:");
  console.log("==============");
  console.log("Si el freelancer tiene un balance alto, significa que:");
  console.log("1. Recibió recompensas de proyectos exitosos");
  console.log("2. Obtuvo tokens de prueba manualmente");
  console.log("3. Recibió ganancias de trading");
  
  console.log("\n💡 Para verificar en el frontend:");
  console.log("1. Conecta con la cuenta del freelancer");
  console.log("2. El balance debería aparecer automáticamente");
  console.log("3. En mercados resueltos como exitosos, verás el mensaje '¡Recompensa Recibida!'");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
