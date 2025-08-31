const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 PRUEBA RÁPIDA DE RATIO 1 TUSDC = 1 TOKEN");
  console.log("=============================================");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  // Conectar al token TUSDC
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const testToken = TestERC20.attach("0x162A433068F51e18b7d13932F27e66a3f99E6890");
  
  try {
    // Verificar balance de Trader1
    const balance = await testToken.balanceOf(trader1.address);
    console.log(`💰 Balance de Trader1: ${ethers.formatUnits(balance, 6)} TUSDC`);
    
    // Crear un mercado simple
    const MarketFactory = await ethers.getContractFactory("MarketFactory");
    const marketFactory = MarketFactory.attach("0x1429859428C0aBc9C2C47C8Ee9FBaf82cFA0F20f");
    
    console.log("\n📦 Creando mercado de prueba...");
    const rewardAmount = ethers.parseUnits("1000", 6);
    
    const tx = await marketFactory.connect(client).createMarket(
      "Prueba de Ratio 1:1",
      "Test simple",
      "Test simple",
      resolver.address,
      testToken.address,
      rewardAmount
    );
    
    const receipt = await tx.wait();
    const marketCreatedEvent = receipt.logs.find(
      log => log.fragment && log.fragment.name === "MarketCreated"
    );
    
    const marketAddress = marketCreatedEvent.args[1];
    console.log("✅ Mercado creado:", marketAddress);
    
    // Financiar mercado
    const approveTx = await testToken.connect(client).approve(marketAddress, rewardAmount);
    await approveTx.wait();
    
    const TaskMarket = await ethers.getContractFactory("TaskMarket");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    const fundTx = await taskMarket.connect(client).fundMarket();
    await fundTx.wait();
    console.log("✅ Mercado financiado");
    
    // Freelancer acepta
    const acceptTx = await taskMarket.connect(freelancer).acceptTask();
    await acceptTx.wait();
    console.log("✅ Tarea aceptada");
    
    // Probar compra de 100 TUSDC
    const amountToSpend = ethers.parseUnits("100", 6);
    
    console.log(`\n🔄 Probando compra de 100 TUSDC...`);
    
    // Aprobar tokens
    const approveTraderTx = await testToken.connect(trader1).approve(marketAddress, amountToSpend);
    await approveTraderTx.wait();
    
    // Comprar tokens SUCCESS
    const buyTx = await taskMarket.connect(trader1).buySuccess(amountToSpend);
    await buyTx.wait();
    
    // Verificar cuántos tokens recibió
    const successToken = await taskMarket.successToken();
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const tokenBalance = await SuccessTokenContract.balanceOf(trader1.address);
    
    console.log(`💰 TUSDC gastados: 100`);
    console.log(`🎯 Tokens recibidos: ${ethers.formatUnits(tokenBalance, 18)}`);
    console.log(`📊 Ratio: ${ethers.formatUnits(tokenBalance, 18)} / 100 = ${Number(ethers.formatUnits(tokenBalance, 18)) / 100}`);
    
    // Verificar que el ratio es 1:1
    const ratio = Number(ethers.formatUnits(tokenBalance, 18)) / 100;
    if (Math.abs(ratio - 1) < 0.01) {
      console.log("✅ Ratio correcto: 1 TUSDC = 1 token");
    } else {
      console.log("❌ Ratio incorrecto!");
    }
    
    console.log("\n🎉 ¡Prueba completada!");
    
  } catch (error) {
    console.error("❌ Error en la prueba:", error);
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

