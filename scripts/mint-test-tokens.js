const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🪙 Iniciando minteo de tokens de prueba...");

  // Leer la información del deployment
  let deploymentInfo;
  try {
    deploymentInfo = JSON.parse(fs.readFileSync("deployment-base-sepolia.json", "utf8"));
  } catch (error) {
    console.error("❌ No se pudo leer deployment-base-sepolia.json");
    console.error("Ejecuta primero: npx hardhat run scripts/deploy-base-sepolia.js --network baseSepolia");
    return;
  }

  const [signer] = await hre.ethers.getSigners();
  console.log(`👤 Cuenta actual: ${signer.address}`);

  // Conectar al contrato TestERC20
  const testToken = await hre.ethers.getContractAt("TestERC20", deploymentInfo.contracts.TestToken);
  
  // Cantidad a mintear (100,000 TUSDC)
  const amount = hre.ethers.parseUnits("100000", 6);
  
  console.log(`\n💎 Minteando ${hre.ethers.formatUnits(amount, 6)} TUSDC...`);
  
  const tx = await testToken.mint(signer.address, amount);
  await tx.wait();
  
  // Verificar balance
  const balance = await testToken.balanceOf(signer.address);
  console.log(`✅ Minteo completado!`);
  console.log(`💰 Nuevo balance: ${hre.ethers.formatUnits(balance, 6)} TUSDC`);
  
  console.log("\n📌 Próximos pasos:");
  console.log("1. Importa el token en MetaMask:");
  console.log(`   - Dirección del token: ${deploymentInfo.contracts.TestToken}`);
  console.log("   - Símbolo: TUSDC");
  console.log("   - Decimales: 6");
  console.log("\n2. Ya puedes usar la aplicación frontend con tus tokens de prueba!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
