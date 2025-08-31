const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

// Cuentas de prueba con sus roles
const TEST_ACCOUNTS = [
  { address: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", role: "Deployer" },
  { address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", role: "Client" },
  { address: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", role: "Freelancer" },
  { address: "0x90F79bf6EB2c4f870365E785982E1f101E93b906", role: "Resolver" },
  { address: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65", role: "Trader1" },
  { address: "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc", role: "Trader2" }
];

async function main() {
  console.log("🔍 Verificando balances de cuentas de prueba...\n");
  
  // Conectar a los contratos
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const testToken = TestERC20.attach(ADDRESSES.TestToken);
  
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);

  console.log("💰 BALANCES DE TUSDC:");
  console.log("====================");
  
  for (const account of TEST_ACCOUNTS) {
    try {
      const balance = await testToken.balanceOf(account.address);
      const balanceFormatted = ethers.formatUnits(balance, 6);
      console.log(`${account.role.padEnd(12)} (${account.address.slice(0,6)}...${account.address.slice(-4)}): ${balanceFormatted} TUSDC`);
    } catch (error) {
      console.log(`${account.role.padEnd(12)} (${account.address.slice(0,6)}...${account.address.slice(-4)}): ERROR - ${error.message}`);
    }
  }

  console.log("\n📊 INFORMACIÓN DE MERCADOS:");
  console.log("============================");
  
  try {
    const marketCount = await marketFactory.marketCount();
    console.log(`Total de mercados: ${marketCount}`);
    
    for (let i = 0; i < marketCount; i++) {
      const marketInfo = await marketFactory.getMarketInfo(i);
      console.log(`\n📦 Mercado ${i}:`);
      console.log(`   Dirección: ${marketInfo.marketAddress}`);
      console.log(`   Cliente: ${marketInfo.client}`);
      console.log(`   Descripción: ${marketInfo.description}`);
      console.log(`   Recompensa: ${ethers.formatUnits(marketInfo.rewardAmount, 6)} TUSDC`);
      
      // Verificar estado del mercado
      const TaskMarket = await ethers.getContractFactory("TaskMarket");
      const taskMarket = TaskMarket.attach(marketInfo.marketAddress);
      
      const currentState = await taskMarket.currentState();
      const stateNames = ["Created", "Funded", "InProgress", "Resolved"];
      console.log(`   Estado: ${currentState} (${stateNames[currentState] || 'Unknown'})`);
      
      if (currentState >= 3) { // Resolved
        const wasSuccessful = await taskMarket.wasSuccessful();
        console.log(`   Resultado: ${wasSuccessful ? 'EXITOSO ✅' : 'FALLIDO ❌'}`);
      }
      
      // Verificar balances de tokens de resultado para las cuentas de prueba
      if (currentState >= 1) { // Funded or later
        console.log("\n   🎯 Balances de tokens de resultado:");
        
        for (const account of TEST_ACCOUNTS) {
          try {
            const successBalance = await taskMarket.successTokenBalance(account.address);
            const failureBalance = await taskMarket.failureTokenBalance(account.address);
            
            if (successBalance > 0 || failureBalance > 0) {
              console.log(`      ${account.role}: SUCCESS=${ethers.formatEther(successBalance)}, FAILURE=${ethers.formatEther(failureBalance)}`);
            }
          } catch (error) {
            // Silenciar errores para cuentas sin tokens
          }
        }
      }
    }
  } catch (error) {
    console.log("Error obteniendo información de mercados:", error.message);
  }

  console.log("\n🔧 CONFIGURACIÓN PARA METAMASK:");
  console.log("================================");
  console.log("Para probar el frontend correctamente, necesitas importar estas cuentas en MetaMask:");
  console.log("");
  console.log("🌐 Red de Hardhat:");
  console.log("   Nombre: Hardhat Local");
  console.log("   RPC URL: http://127.0.0.1:8545");
  console.log("   Chain ID: 31337");
  console.log("   Símbolo: ETH");
  console.log("");
  console.log("🔑 Claves privadas para importar:");
  console.log("   Deployer:   0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80");
  console.log("   Client:     0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d");
  console.log("   Freelancer: 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a");
  console.log("   Resolver:   0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6");
  console.log("   Trader1:    0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a");
  console.log("   Trader2:    0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba");
  console.log("");
  console.log("📝 Pasos para configurar MetaMask:");
  console.log("1. Abrir MetaMask");
  console.log("2. Ir a Settings > Networks > Add Network");
  console.log("3. Agregar la red Hardhat Local con los datos de arriba");
  console.log("4. Ir a Import Account");
  console.log("5. Pegar una de las claves privadas");
  console.log("6. Repetir para cada cuenta que quieras probar");
  console.log("");
  console.log("🎯 Para probar las ganancias, usa la cuenta Trader1 que debería tener tokens ganadores.");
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
