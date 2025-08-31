const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 PRUEBA DE RATIO EN NUEVO MERCADO");
  console.log("====================================");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  try {
    // Conectar al token TUSDC
    const TestERC20 = await ethers.getContractFactory("TestERC20");
    const testToken = TestERC20.attach("0xD84379CEae14AA33C123Af12424A37803F885889");
    
    // Conectar al MarketFactory
    const MarketFactory = await ethers.getContractFactory("MarketFactory");
    const marketFactory = MarketFactory.attach("0x4EE6eCAD1c2Dae9f525404De8555724e3c35d07B");
    
    // Verificar balances
    const clientBalance = await testToken.balanceOf(client.address);
    const trader1Balance = await testToken.balanceOf(trader1.address);
    
    console.log(`💰 Balance de Client: ${ethers.formatUnits(clientBalance, 6)} TUSDC`);
    console.log(`💰 Balance de Trader1: ${ethers.formatUnits(trader1Balance, 6)} TUSDC`);
    
    // Mint tokens si es necesario
    if (clientBalance === 0n) {
      console.log("🔄 Minting tokens para Client...");
      const mintAmount = ethers.parseUnits("50000", 6);
      const mintTx = await testToken.mint(client.address, mintAmount);
      await mintTx.wait();
      console.log("✅ Tokens minted para Client");
    }
    
    if (trader1Balance === 0n) {
      console.log("🔄 Minting tokens para Trader1...");
      const mintAmount = ethers.parseUnits("50000", 6);
      const mintTx = await testToken.mint(trader1.address, mintAmount);
      await mintTx.wait();
      console.log("✅ Tokens minted para Trader1");
    }
    
    // Crear mercado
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
    console.log("💸 Financiando mercado...");
    const approveTx = await testToken.connect(client).approve(marketAddress, rewardAmount);
    await approveTx.wait();
    
    const TaskMarket = await ethers.getContractFactory("TaskMarket");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    const fundTx = await taskMarket.connect(client).fundMarket();
    await fundTx.wait();
    console.log("✅ Mercado financiado");
    
    // Freelancer acepta
    console.log("👷 Freelancer acepta tarea...");
    const acceptTx = await taskMarket.connect(freelancer).acceptTask();
    await acceptTx.wait();
    console.log("✅ Tarea aceptada");
    
    // Probar compra de 100 TUSDC
    console.log("\n🔄 Probando compra de 100 TUSDC...");
    const amountToSpend = ethers.parseUnits("100", 6);
    
    // Aprobar tokens
    const approveTraderTx = await testToken.connect(trader1).approve(marketAddress, amountToSpend);
    await approveTraderTx.wait();
    console.log("✅ Tokens aprobados");
    
    // Comprar tokens SUCCESS
    const buyTx = await taskMarket.connect(trader1).buySuccess(amountToSpend);
    await buyTx.wait();
    console.log("✅ Compra completada");
    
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
    console.error("Detalles del error:", error.message);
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

