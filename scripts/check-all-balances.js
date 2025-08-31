const { ethers } = require("hardhat");

async function main() {
  console.log("💰 VERIFICACIÓN DE BALANCES DE TODAS LAS CUENTAS");
  console.log("===============================================");

  // Obtener todas las cuentas
  const accounts = await ethers.getSigners();
  
  // Obtener contratos
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const testTokenAddress = "0x70e0bA845a1A0F2DA3359C97E0285013525FFC49";
  const testToken = TestERC20.attach(testTokenAddress);

  console.log("\n📊 BALANCES DE TUSDC:");
  console.log("=====================");

  for (let i = 0; i < accounts.length; i++) {
    const account = accounts[i];
    const balance = await testToken.balanceOf(account.address);
    const balanceFormatted = ethers.formatUnits(balance, 6);
    
    console.log(`Cuenta ${i}: ${account.address}`);
    console.log(`  Balance: ${balanceFormatted} TUSDC`);
    console.log(`  Balance (raw): ${balance.toString()}`);
    console.log("");
  }

  // Verificar si las cuentas tienen permisos de mint
  console.log("🔧 VERIFICACIÓN DE PERMISOS DE MINT:");
  console.log("====================================");

  const deployer = accounts[0];
  const deployerBalance = await testToken.balanceOf(deployer.address);
  console.log(`Deployer (Cuenta 0): ${ethers.formatUnits(deployerBalance, 6)} TUSDC`);

  // Verificar si el deployer puede hacer mint
  try {
    const mintAmount = ethers.parseUnits("1000", 6);
    const tx = await testToken.connect(deployer).mint(deployer.address, mintAmount);
    await tx.wait();
    console.log("✅ Deployer puede hacer mint");
    
    // Revertir el mint para no afectar el estado
    const burnTx = await testToken.connect(deployer).burn(mintAmount);
    await burnTx.wait();
    console.log("✅ Mint revertido");
  } catch (error) {
    console.log("❌ Deployer no puede hacer mint:", error.message);
  }

  console.log("\n🎯 RECOMENDACIONES:");
  console.log("==================");
  console.log("1. Si los balances están en 0, los usuarios necesitan obtener tokens de prueba");
  console.log("2. El botón 'Obtener Tokens de Prueba' debería funcionar para todas las cuentas");
  console.log("3. Verificar que el contrato TestERC20 tenga la función mint pública");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
