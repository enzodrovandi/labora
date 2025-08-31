# Labora: Futarchy-Based Freelance Marketplace

**Tagline:** Don't set prices. Let the market discover them.

## Overview

**Labora** is a revolutionary freelance platform that replaces the inefficient process of setting fixed prices for tasks. Instead of clients guessing the value of work, we use a decentralized prediction market to let the collective wisdom of the market discover the true cost and feasibility of any given task.

### Current Status: **FULLY FUNCTIONAL**

- **Prediction markets** with bidirectional trading
- **Enhanced AMM algorithm** inspired by Polymarket
- **Complete frontend** with modern UI
- **Automatic reward system**
- **Multi-user** simultaneous trading

## Problems We Solve

### 1. The Economic Calculation Problem (Ludwig von Mises)
A client setting a fixed price for a complex task acts as a central planner. They lack the necessary information to determine a "correct" price. **Labora solves this** by creating a market mechanism where the price (in this case, the probability of completion) is discovered dynamically through the voluntary actions of many individuals with distributed knowledge.

### 2. Subjective Theory of Value (Carl Menger)
The platform operates on the principle that value is subjective. A task's "price" isn't an objective number, but an equilibrium point reached through the interaction of:
- The client's valuation (the reward)
- The freelancers' valuation (effort vs reward)
- The speculators' valuation (perceived risk and opportunity)

## How It Works: Core Mechanism

### 1. Fund a Reward, Not a Price
A client posts a task with clear completion criteria and funds a **Reward Pool** (e.g., 1,000 USDC). They are not setting a price; they are stating the maximum they are willing to pay for a successful outcome.

### 2. Create the Market
The platform automatically creates a prediction market for the task with two outcome tokens: `TASK_SUCCESS` and `TASK_FAILURE`. The key rule is that 1 `SUCCESS` token + 1 `FAILURE` token can always be redeemed for 1 USDC from the trading pool.

### 3. Price Discovery in Action
The market opens for trading. Freelancers, clients, and speculators can buy and sell these tokens.
- The price of the `TASK_SUCCESS` token acts as a real-time probability of the task's completion.
- **Low Price Signal ($0.20):** The market signals that the reward is too low, the scope is unclear, or the required skills are too rare.
- **High Price Signal ($0.90):** The market signals high confidence, attracting skilled freelancers.

### 4. Execution & Resolution
A freelancer completes the task. A designated `resolver` verifies the work.
- **On Success:** The market resolves to "Success." The freelancer claims the entire **Reward Pool**. Traders holding `TASK_SUCCESS` tokens can redeem each for 1 USDC.
- **On Failure:** The Reward Pool returns to the client. Traders holding `TASK_FAILURE` tokens redeem each for 1 USDC.

## Technical Architecture

### Smart Contracts
- **TaskMarket.sol**: Main contract managing individual markets
- **OutcomeToken.sol**: ERC20 tokens for SUCCESS/FAILURE outcomes
- **MarketFactory.sol**: Factory for creating new markets

### AMM Algorithm (Automated Market Maker)
```solidity
// Price formula based on liquidity pools
uint256 successPrice = (successPool * 100) / (successPool + failurePool);
uint256 failurePrice = (failurePool * 100) / (successPool + failurePool);
```

### Technical Features
- **Trading Fees**: 0.3% per transaction
- **Decimals**: 6 (USDC compatible)
- **Virtual Liquidity**: Scalable initial pools
- **Automatic Resolution**: Based on objective criteria

## Quick Start

### Prerequisites
- Node.js 16+
- MetaMask
- Git

### Installation
```bash
# Clone repository
git clone <REPO_URL>
cd labora

# Install dependencies
npm install
cd frontend && npm install && cd ..

# Compile contracts
npx hardhat compile
```

### Run Complete System
```bash
# Terminal 1: Start Hardhat node
npx hardhat node

# Terminal 2: Deploy contracts
npx hardhat run scripts/deploy.js --network localhost

# Terminal 3: Start frontend
cd frontend && npm start
```

### Configure MetaMask
- **Network**: Hardhat Local
- **RPC URL**: http://127.0.0.1:8545
- **Chain ID**: 31337

## Testing

### Complete System Test
```bash
npx hardhat run scripts/test-complete-flow.js --network localhost
```

### Multi-User Simulation
```bash
npx hardhat run scripts/multi-user-simulation.js --network localhost
```

### P&L Test
```bash
npx hardhat run scripts/test-pnl.js --network localhost
```

## Technology Stack

### Backend
- **Blockchain**: Base (Ethereum L2)
- **Smart Contracts**: Solidity 0.8.19
- **Framework**: Hardhat
- **Testing**: JavaScript/Node.js

### Frontend
- **Framework**: React 19 + TypeScript
- **Web3**: ethers.js 6.13.4
- **UI**: Tailwind CSS + Radix UI
- **Design**: Modern and responsive

### Tokens
- **Standard**: ERC20
- **Decimals**: 6 (USDC compatible)
- **Functionality**: Controlled mint/burn

## Use Cases

### For Clients
- Post tasks with clear criteria
- Receive real-time market feedback
- Pay only for successful outcomes

### For Freelancers
- See opportunities with market prices
- Compete based on skills, not prices
- Receive automatic payments upon completion

### For Traders
- Speculate on project viability
- Earn rewards for correct predictions
- Provide market liquidity

## System Benefits

### Market Efficiency
- Dynamically discovered prices
- Efficiently used distributed information
- Aligned incentives for all participants

### Transparency
- All trades are public
- Real-time prices
- Objective criteria-based resolution

### Automation
- Automatic payments
- Programmatic resolution
- No intermediaries

## Future Development

### Phase 2: Scalability
- Multi-blockchain integration
- Decentralized reputation system
- Freelancer insurance markets

### Phase 3: Governance
- DAO for protocol decisions
- Proposal and voting system
- Fee distribution to holders

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

**Labora** represents the convergence of traditional freelancing with advanced prediction markets, creating a more efficient, transparent, and fair ecosystem for all participants.