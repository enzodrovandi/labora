const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("💰 Distribuyendo tokens de prueba...");
  
  const [deployer] = await ethers.getSigners();
  
  // Cuentas que recibirán tokens
  const recipients = [
    "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", // deployer
    "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // client
    "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", // freelancer
    "0x90F79bf6EB2c4f870365E785982E1f101E93b906", // resolver
    "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65", // trader 1
    "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc", // trader 2
  ];
  
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const testToken = TestERC20.attach(ADDRESSES.TestToken);
  
  const amountToSend = ethers.parseUnits("50000", 6); // 50,000 TUSDC cada uno
  
  for (const recipient of recipients) {
    try {
      const tx = await testToken.mint(recipient, amountToSend);
      await tx.wait();
      console.log(`✅ Enviado 50,000 TUSDC a ${recipient}`);
    } catch (error) {
      console.error(`❌ Error enviando a ${recipient}:`, error.message);
    }
  }
  
  console.log("\n🎉 ¡Distribución de tokens completada!");
  console.log("Cada cuenta ahora tiene 50,000 TUSDC para hacer trading");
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
