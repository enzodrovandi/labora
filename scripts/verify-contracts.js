const { ethers } = require("hardhat");

// Direcciones del último despliegue
const ADDRESSES = {
  MarketFactory: "0x1613beB3B2C4f22Ee086B2b38C1476A3cE7f78E8",
  TestToken: "0xf5059a5D33d5853360D16C683c16e67980206f36"
};

async function main() {
  console.log("🔍 VERIFICANDO CONTRATOS DESPLEGADOS");
  console.log("===================================");
  
  try {
    const [deployer] = await ethers.getSigners();
    console.log(`👤 Cuenta verificadora: ${deployer.address}`);
    
    // Verificar balances de ETH
    const ethBalance = await ethers.provider.getBalance(deployer.address);
    console.log(`💰 Balance ETH: ${ethers.formatEther(ethBalance)} ETH`);
    
    console.log("\n🏭 Verificando MarketFactory...");
    
    // Verificar que el código existe en la dirección
    const factoryCode = await ethers.provider.getCode(ADDRESSES.MarketFactory);
    if (factoryCode === "0x") {
      console.log("❌ No hay código en la dirección de MarketFactory");
      console.log("🔧 Necesitas redesplegar los contratos");
      return;
    }
    console.log("✅ MarketFactory tiene código desplegado");
    
    console.log("\n💰 Verificando TestToken...");
    const tokenCode = await ethers.provider.getCode(ADDRESSES.TestToken);
    if (tokenCode === "0x") {
      console.log("❌ No hay código en la dirección de TestToken");
      console.log("🔧 Necesitas redesplegar los contratos");
      return;
    }
    console.log("✅ TestToken tiene código desplegado");
    
    // Intentar conectar a los contratos
    console.log("\n🔗 Conectando a contratos...");
    
    try {
      const marketFactory = await ethers.getContractAt("MarketFactory", ADDRESSES.MarketFactory);
      const owner = await marketFactory.owner();
      console.log(`✅ MarketFactory owner: ${owner}`);
      
      const marketCount = await marketFactory.marketCount();
      console.log(`📊 Mercados creados: ${marketCount.toString()}`);
      
    } catch (error) {
      console.log(`❌ Error conectando a MarketFactory: ${error.message}`);
    }
    
    try {
      const testToken = await ethers.getContractAt("TestERC20", ADDRESSES.TestToken);
      const name = await testToken.name();
      const symbol = await testToken.symbol();
      console.log(`✅ Token: ${name} (${symbol})`);
      
      const totalSupply = await testToken.totalSupply();
      console.log(`📊 Total Supply: ${ethers.formatUnits(totalSupply, 6)} tokens`);
      
    } catch (error) {
      console.log(`❌ Error conectando a TestToken: ${error.message}`);
    }
    
    console.log("\n✅ VERIFICACIÓN COMPLETADA");
    
  } catch (error) {
    console.error("❌ Error general:", error);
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
