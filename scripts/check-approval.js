const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 Verificando aprobación de tokens");
  console.log("===================================");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  // Usar el mercado 16
  const marketAddress = "0x081B46D94207710471669a89216E26B5C6c5a82d";
  
  try {
    // Conectar al token TUSDC
    const TestERC20 = await ethers.getContractFactory("TestERC20");
    const testToken = TestERC20.attach("0x162A433068F51e18b7d13932F27e66a3f99E6890");
    
    // Verificar balance de Trader1
    const balance = await testToken.balanceOf(trader1.address);
    console.log(`💰 Balance de Trader1: ${ethers.formatUnits(balance, 6)} TUSDC`);
    
    // Verificar aprobación actual
    const currentAllowance = await testToken.allowance(trader1.address, marketAddress);
    console.log(`🔐 Aprobación actual: ${ethers.formatUnits(currentAllowance, 6)} TUSDC`);
    
    // Verificar si necesitamos aprobar más
    const amountToSpend = ethers.parseUnits("100", 6);
    if (currentAllowance < amountToSpend) {
      console.log("🔄 Aprobando tokens...");
      const approveTx = await testToken.connect(trader1).approve(marketAddress, amountToSpend);
      await approveTx.wait();
      console.log("✅ Tokens aprobados");
      
      const newAllowance = await testToken.allowance(trader1.address, marketAddress);
      console.log(`🔐 Nueva aprobación: ${ethers.formatUnits(newAllowance, 6)} TUSDC`);
    } else {
      console.log("✅ Aprobación suficiente");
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

