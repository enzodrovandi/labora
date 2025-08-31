const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

// Cuentas que necesitan tokens para probar con MetaMask
const ACCOUNTS_TO_FUND = [
  "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", // deployer
  "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // client  
  "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", // freelancer
  "0x90F79bf6EB2c4f870365E785982E1f101E93b906", // resolver
  "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65", // trader 1
  "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc", // trader 2
];

function getAccountRole(address) {
  const roles = {
    "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266": "deployer",
    "0x70997970C51812dc3A010C7d01b50e0d17dc79C8": "client",
    "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC": "freelancer",
    "0x90F79bf6EB2c4f870365E785982E1f101E93b906": "resolver",
    "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65": "trader",
    "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc": "trader"
  };
  return roles[address] || "unknown";
}

async function main() {
  console.log("🦊 Configurando entorno para MetaMask...");
  console.log("========================================");
  
  const [deployer] = await ethers.getSigners();
  
  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    console.log("📝 Verificando configuración inicial...");
    
    // 1. Verificar que el resolver esté aprobado
    const resolverAddress = "0x90F79bf6EB2c4f870365E785982E1f101E93b906";
    const isResolverApproved = await marketFactory.isResolverApproved(resolverAddress);
    
    if (!isResolverApproved) {
      console.log("⚙️ Aprobando resolver...");
      const tx = await marketFactory.setResolverApproval(resolverAddress, true);
      await tx.wait();
      console.log("✅ Resolver aprobado");
    } else {
      console.log("✅ Resolver ya está aprobado");
    }

    // 2. Verificar que el token esté soportado
    const isTokenSupported = await marketFactory.isTokenSupported(ADDRESSES.TestToken);
    
    if (!isTokenSupported) {
      console.log("⚙️ Agregando soporte para TestToken...");
      const tx = await marketFactory.setTokenSupport(ADDRESSES.TestToken, true);
      await tx.wait();
      console.log("✅ TestToken agregado como soportado");
    } else {
      console.log("✅ TestToken ya está soportado");
    }

    // 3. Distribuir tokens a todas las cuentas para MetaMask
    console.log("\n💰 Distribuyendo tokens para MetaMask...");
    const tokenAmount = ethers.parseUnits("50000", 6); // 50,000 TUSDC por cuenta
    
    for (const account of ACCOUNTS_TO_FUND) {
      try {
        // Verificar balance actual
        const currentBalance = await testToken.balanceOf(account);
        const currentBalanceFormatted = ethers.formatUnits(currentBalance, 6);
        
        if (Number(currentBalanceFormatted) < 10000) { // Si tiene menos de 10k, dar más tokens
          const tx = await testToken.mint(account, tokenAmount);
          await tx.wait();
          console.log(`✅ ${ethers.formatUnits(tokenAmount, 6)} TUSDC → ${account.slice(0, 6)}...${account.slice(-4)}`);
        } else {
          console.log(`✅ ${account.slice(0, 6)}...${account.slice(-4)} ya tiene suficientes tokens`);
        }
      } catch (error) {
        console.error(`❌ Error enviando tokens a ${account}:`, error.message);
      }
    }

    // 4. Crear un mercado de demostración listo para trading
    console.log("\n📦 Creando mercado de demostración...");
    
    const clientAddress = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
    const freelancerAddress = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC";
    const rewardAmount = ethers.parseUnits("2000", 6); // 2,000 TUSDC
    
    // Crear mercado con el cliente
    await network.provider.request({
      method: "hardhat_impersonateAccount",
      params: [clientAddress],
    });
    
    const clientSigner = await ethers.getSigner(clientAddress);
    
    try {
      const createTx = await marketFactory.connect(clientSigner).createMarket(
        "🚀 Desarrollar DApp completa - DEMO PARA METAMASK",
        "- Frontend React moderno\n- Smart contracts seguros\n- Integración Web3\n- Tests completos\n- Documentación detallada",
        "- Código fuente completo en GitHub\n- Demo funcional desplegada\n- Documentación técnica\n- Video explicativo del proyecto",
        resolverAddress,
        ADDRESSES.TestToken,
        rewardAmount
      );
      
      const receipt = await createTx.wait();
      const marketCreatedEvent = receipt.logs.find(
        log => log.fragment && log.fragment.name === "MarketCreated"
      );
      
      if (marketCreatedEvent) {
        const marketAddress = marketCreatedEvent.args[1];
        console.log("✅ Mercado demo creado:", marketAddress);
        
        // Financiar el mercado
        console.log("💸 Financiando mercado demo...");
        
        const approveTx = await testToken.connect(clientSigner).approve(marketAddress, rewardAmount);
        await approveTx.wait();
        
        const taskMarket = TaskMarket.attach(marketAddress);
        const fundTx = await taskMarket.connect(clientSigner).fundMarket();
        await fundTx.wait();
        console.log("✅ Mercado financiado");
        
        // Freelancer acepta la tarea
        console.log("👷 Freelancer acepta la tarea...");
        
        await network.provider.request({
          method: "hardhat_impersonateAccount",
          params: [freelancerAddress],
        });
        
        const freelancerSigner = await ethers.getSigner(freelancerAddress);
        const acceptTx = await taskMarket.connect(freelancerSigner).acceptTask();
        await acceptTx.wait();
        console.log("✅ Tarea aceptada - ¡LISTO PARA TRADING!");
        
        // Mostrar precios iniciales
        const successPrice = await taskMarket.getSuccessPrice();
        const failurePrice = await taskMarket.getFailurePrice();
        console.log(`📊 Precios iniciales: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
        
      }
    } catch (error) {
      console.log("⚠️ Mercado demo ya existe o error:", error.message);
    }
    
    await network.provider.request({
      method: "hardhat_stopImpersonatingAccount",
      params: [clientAddress],
    });
    
    await network.provider.request({
      method: "hardhat_stopImpersonatingAccount", 
      params: [freelancerAddress],
    });

    // 5. Información final para el usuario
    console.log("\n🎉 ¡Configuración para MetaMask completada!");
    console.log("==========================================");
    console.log("");
    console.log("🔧 CONFIGURACIÓN DE METAMASK:");
    console.log("------------------------------");
    console.log("Red: Hardhat Local");
    console.log("RPC URL: http://127.0.0.1:8545");
    console.log("Chain ID: 31337");
    console.log("Símbolo: ETH");
    console.log("");
    console.log("📝 DIRECCIONES DE CONTRATOS:");
    console.log("-----------------------------");
    console.log("MarketFactory:", ADDRESSES.MarketFactory);
    console.log("TestToken (TUSDC):", ADDRESSES.TestToken);
    console.log("");
    console.log("🏦 CUENTAS CON TOKENS:");
    console.log("-----------------------");
    for (const account of ACCOUNTS_TO_FUND) {
      const balance = await testToken.balanceOf(account);
      const role = getAccountRole(account);
      console.log(`${role.toUpperCase().padEnd(10)} ${account} → ${ethers.formatUnits(balance, 6)} TUSDC`);
    }
    console.log("");
    console.log("🚀 SIGUIENTE PASO:");
    console.log("-------------------");
    console.log("1. Abre MetaMask");
    console.log("2. Importa una de las cuentas usando su clave privada");
    console.log("3. Agrega la red Hardhat Local con los datos de arriba");
    console.log("4. Ve a http://localhost:3000");
    console.log("5. Conecta tu wallet y ¡empieza a usar Labora!");
    console.log("");
    console.log("🔑 CLAVES PRIVADAS DE PRUEBA:");
    console.log("------------------------------");
    console.log("Client: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d");
    console.log("Freelancer: 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a");
    console.log("Resolver: 0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6");
    console.log("Trader: 0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a");
    console.log("");
    console.log("⚠️  IMPORTANTE: Estas son claves de prueba públicas.");
    console.log("    NUNCA las uses en mainnet o con dinero real.");

  } catch (error) {
    console.error("❌ Error en la configuración:", error);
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