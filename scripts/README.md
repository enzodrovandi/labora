# Labora Scripts

This folder contains the main scripts for deploying, testing, and interacting with the Labora system.

## Main Scripts

### **deploy.js**
Main script to deploy all contracts to the local network.
```bash
npx hardhat run scripts/deploy.js --network localhost
```

### **get-addresses.js**
Gets the addresses of deployed contracts.
```bash
npx hardhat run scripts/get-addresses.js --network localhost
```

## Test Scripts

### **test-complete-flow.js**
Complete system flow test: market creation, trading, resolution, and winnings claim.
```bash
npx hardhat run scripts/test-complete-flow.js --network localhost
```

### **test-improved-amm.js**
Specific test of the improved AMM algorithm with fees and standardized decimals.
```bash
npx hardhat run scripts/test-improved-amm.js --network localhost
```

### **test-multi-trader-amm.js**
Simulation of multiple traders interacting simultaneously with the market.
```bash
npx hardhat run scripts/test-multi-trader-amm.js --network localhost
```

### **multi-user-simulation.js**
Intensive simulation of multiple users with different trading strategies.
```bash
npx hardhat run scripts/multi-user-simulation.js --network localhost
```

### **test-pnl.js**
Test of real-time P&L (Profit & Loss) calculation.
```bash
npx hardhat run scripts/test-pnl.js --network localhost
```

## Recommended Execution Order

1. **deploy.js** - Deploy contracts
2. **get-addresses.js** - Verify addresses
3. **test-complete-flow.js** - Basic system test
4. **test-improved-amm.js** - AMM test
5. **multi-user-simulation.js** - Advanced test

## Use Cases

- **Development**: Use `deploy.js` and `test-complete-flow.js`
- **AMM Testing**: Use `test-improved-amm.js`
- **Simulation**: Use `multi-user-simulation.js`
- **Debugging**: Use `test-pnl.js` to verify calculations
