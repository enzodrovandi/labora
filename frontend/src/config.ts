// Configuración de la aplicación Labora
export const CONFIG = {
  // Direcciones de contratos (actualizar con las direcciones reales)
  CONTRACTS: {
    MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
  },
  
  // Configuración de red
  NETWORK: {
    chainId: 31337, // Hardhat local network
    name: "Hardhat Local",
    rpcUrl: "http://127.0.0.1:8545"
  },
  
  // Configuración de tokens
  TOKENS: {
    TUSDC: {
      address: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
      symbol: "TUSDC",
      decimals: 6,
      name: "Test USDC"
    }
  }
};

// Cuentas de prueba de Hardhat
export const TEST_ACCOUNTS = [
  {
    address: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
    privateKey: "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
    role: "deployer"
  },
  {
    address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    privateKey: "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
    role: "client"
  },
  {
    address: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
    privateKey: "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a",
    role: "freelancer"
  },
  {
    address: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
    privateKey: "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6",
    role: "resolver"
  }
];
