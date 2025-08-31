const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 DEBUGGEO DE PROPIEDAD DE TOKENS");
  console.log("===================================");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  // Usar el mercado 16
  const marketAddress = "0x081B46D94207710471669a89216E26B5C6c5a82d";
  
  try {
    // Conectar al mercado
    const TaskMarket = await ethers.getContractFactory("TaskMarket");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    // Obtener direcciones de tokens
    const successToken = await taskMarket.successToken();
    const failureToken = await taskMarket.failureToken();
    
    console.log(`📍 SUCCESS Token: ${successToken}`);
    console.log(`📍 FAILURE Token: ${failureToken}`);
    
    // Conectar a los tokens OutcomeToken
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);
    
    // Verificar owner de los tokens
    const successOwner = await SuccessTokenContract.owner();
    const failureOwner = await FailureTokenContract.owner();
    
    console.log(`👑 SUCCESS Token Owner: ${successOwner}`);
    console.log(`👑 FAILURE Token Owner: ${failureOwner}`);
    console.log(`📦 TaskMarket Address: ${marketAddress}`);
    
    // Verificar si TaskMarket es el owner
    if (successOwner === marketAddress) {
      console.log("✅ TaskMarket es el owner de SUCCESS tokens");
    } else {
      console.log("❌ TaskMarket NO es el owner de SUCCESS tokens");
    }
    
    if (failureOwner === marketAddress) {
      console.log("✅ TaskMarket es el owner de FAILURE tokens");
    } else {
      console.log("❌ TaskMarket NO es el owner de FAILURE tokens");
    }
    
    // Verificar si TaskMarket puede mint tokens
    try {
      const mintAmount = ethers.parseUnits("1", 18);
      const mintTx = await SuccessTokenContract.connect(trader1).mint(trader1.address, mintAmount);
      await mintTx.wait();
      console.log("❌ ERROR: Trader1 pudo mint tokens (no debería poder)");
    } catch (error) {
      console.log("✅ Correcto: Trader1 no puede mint tokens");
    }
    
    // Verificar si TaskMarket puede mint tokens
    try {
      const mintAmount = ethers.parseUnits("1", 18);
      const mintTx = await SuccessTokenContract.mint(trader1.address, mintAmount);
      await mintTx.wait();
      console.log("✅ TaskMarket puede mint tokens");
    } catch (error) {
      console.log("❌ ERROR: TaskMarket no puede mint tokens");
      console.log("Error:", error.message);
    }
    
  } catch (error) {
    console.error("❌ Error:", error);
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

