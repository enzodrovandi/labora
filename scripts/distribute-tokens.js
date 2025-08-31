const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("💸 Distribuyendo tokens TUSDC a múltiples cuentas...\n");

  // Leer deployment info
  const deploymentInfo = JSON.parse(fs.readFileSync("deployment-base-sepolia.json", "utf8"));
  
  const [signer] = await hre.ethers.getSigners();
  const testToken = await hre.ethers.getContractAt("TestERC20", deploymentInfo.contracts.TestToken);
  
  // Lista de cuentas a las que enviar tokens
  // Puedes agregar las direcciones de otras cuentas que tengas en MetaMask
  const recipients = [
    // Ejemplo: "0x1234567890123456789012345678901234567890",
    // Agrega aquí las direcciones de otras cuentas que quieras usar
    "0x8b6Ce90C0Ccdba42902124Ba6E3A92625a46F8BF",
    "0xE1581e53E5385636E413cE5416188dc24B685a73",
    "0xdF883198636B5FAD39e3114d89d14945Decde60d"
  ];

  // Si no hay destinatarios configurados, mostrar instrucciones
  if (recipients.length === 0) {
    console.log("📋 Para distribuir tokens:");
    console.log("1. Crea nuevas cuentas en MetaMask");
    console.log("2. Agrega sus direcciones al array 'recipients' en este script");
    console.log("3. Ejecuta el script nuevamente\n");
    
    console.log("💡 Alternativamente, puedes enviar tokens manualmente desde MetaMask");
    console.log(`   Tu balance actual: ${hre.ethers.formatUnits(await testToken.balanceOf(signer.address), 6)} TUSDC`);
    return;
  }

  const amountPerAccount = hre.ethers.parseUnits("50000", 6); // 50,000 TUSDC por cuenta
  
  for (const recipient of recipients) {
    try {
      console.log(`📤 Enviando ${hre.ethers.formatUnits(amountPerAccount, 6)} TUSDC a ${recipient}...`);
      const tx = await testToken.transfer(recipient, amountPerAccount);
      await tx.wait();
      console.log(`   ✅ Transferencia completada`);
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }
  }
  
  // Mostrar balance final
  const finalBalance = await testToken.balanceOf(signer.address);
  console.log(`\n💰 Tu balance final: ${hre.ethers.formatUnits(finalBalance, 6)} TUSDC`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
