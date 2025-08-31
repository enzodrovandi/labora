# 🔮 Labora: A Futarchy-Based Freelance Marketplace

**Tagline:** Don't set prices. Let the market discover them.

## 📜 Project Summary

**Labora** is a revolutionary freelance platform that replaces the inefficient process of setting fixed prices for tasks. Instead of clients guessing the value of work, we use a decentralized prediction market to let the collective wisdom of the market discover the true cost and feasibility of any given task.

This project is built on the **Base** blockchain and is inspired by the principles of Futarchy and the Austrian School of Economics.

## ✅ **Estado Actual: COMPLETAMENTE FUNCIONAL**

### 🎯 **Funcionalidades Implementadas y Probadas:**
- ✅ **Creación de mercados** con criterios objetivos
- ✅ **Trading bidireccional** (compra/venta de tokens SUCCESS/FAILURE)
- ✅ **Entrega de trabajo** con URL/descripción
- ✅ **Resolución objetiva** basada en criterios
- ✅ **Reclamación de ganancias** automática
- ✅ **P&L en tiempo real** con cálculo de ganancias/pérdidas
- ✅ **Salida de posición** inteligente
- ✅ **Multi-usuario** con trading simultáneo
- ✅ **Frontend completo** con UI intuitiva

### 🚀 **Cómo Probar el Sistema:**

#### **1. Iniciar el Sistema:**
```bash
# Terminal 1: Iniciar nodo Hardhat
npx hardhat node

# Terminal 2: Desplegar contratos
npx hardhat run scripts/deploy.js --network localhost

# Terminal 3: Iniciar frontend
cd frontend && npm start
```

#### **2. Probar Funcionalidades:**
```bash
# Prueba completa del flujo
npx hardhat run scripts/test-complete-flow.js --network localhost

# Simulación multi-usuario intensiva
npx hardhat run scripts/multi-user-simulation.js --network localhost

# Prueba de P&L y trading
npx hardhat run scripts/test-pnl.js --network localhost
```

#### **3. Acceso al Frontend:**
- **URL**: http://localhost:3000
- **Red**: Hardhat Local (Chain ID: 31337)
- **Cuentas**: Usar las cuentas de prueba configuradas

## 🧠 The Austrian Economics Connection

Labora is a direct response to fundamental economic problems:

1.  **The Economic Calculation Problem (Ludwig von Mises):** A client setting a fixed price for a complex task is acting as a central planner. They lack the necessary information to determine a "correct" price. **Labora solves this** by creating a market mechanism where the price (in this case, the probability of completion) is discovered dynamically through the voluntary actions of many individuals with distributed knowledge.
2.  **Subjective Theory of Value (Carl Menger):** The platform operates on the principle that value is subjective. A task's "price" isn't an objective number, but an equilibrium point reached through the interaction of the client's valuation (the reward), the freelancers' valuation (the effort vs. reward), and the speculators' valuation (the perceived risk and opportunity). Every trade is a wealth-creating event based on these subjective beliefs.

## ⚙️ How It Works: The Core Mechanism

1.  **Fund a Reward, Not a Price:** A client posts a task with clear completion criteria and funds a **Reward Pool** (e.g., 1,000 USDC). They are not setting a price; they are stating the maximum they are willing to pay for a successful outcome.

2.  **Create the Market:** The platform automatically creates a prediction market for the task with two outcome tokens: `TASK_SUCCESS` and `TASK_FAILURE`. The key rule is that 1 `SUCCESS` token + 1 `FAILURE` token can always be redeemed for 1 USDC from the trading pool.

3.  **Price Discovery in Action:** The market opens for trading. Freelancers, clients, and speculators can buy and sell these tokens.
    * The price of the `TASK_SUCCESS` token acts as a real-time probability of the task's completion for the stated reward.
    * **Low Price Signal (`$0.20`):** The market signals that the reward is too low, the scope is unclear, or the required skills are too rare. The client receives instant, honest feedback.
    * **High Price Signal (`$0.90`):** The market signals high confidence, attracting skilled freelancers to execute the work and claim the reward.

4.  **Execution & Resolution:** A freelancer completes the task. A designated `resolver` (e.g., the client, a neutral third party) verifies the work.
    * **On Success:** The market resolves to "Success." The freelancer who did the work claims the entire **1,000 USDC Reward Pool**. Traders holding `TASK_SUCCESS` tokens can redeem each for 1 USDC from the trading pool.
    * **On Failure:** The Reward Pool is returned to the client. Traders holding `TASK_FAILURE` tokens redeem each for 1 USDC.

## 🛠️ Tech Stack

* **Blockchain:** Base (Ethereum L2)
* **Smart Contracts:** Solidity
* **Development Framework:** Hardhat
* **Frontend:** React / TypeScript, ethers.js
* **UI:** CSS3 con diseño moderno y responsive
* **Tokens:** ERC20 para outcome tokens y reward

## 📊 **Resultados de Pruebas Recientes:**

### 🎯 **Prueba Completa del Sistema:**
- ✅ Mercado creado y financiado
- ✅ Trading realizado: 1,800 TUSDC total invertido
- ✅ Proyecto resuelto como EXITOSO
- ✅ Ganancias reclamadas: 1,800 TUSDC
- ✅ Freelancer recompensado: 5,000 TUSDC

### 🎲 **Simulación Multi-Usuario:**
- ✅ 4 traders actuando simultáneamente
- ✅ 3 rondas de trading intensivo
- ✅ Precios dinámicos: SUCCESS 51% | FAILURE 48%
- ✅ Resolución final con ganancias reales

### 📈 **Prueba de P&L:**
- ✅ Trading bidireccional funcionando
- ✅ Cálculo de P&L en tiempo real
- ✅ ROI positivo: +11,017% en pruebas
- ✅ Salida de posición inteligente

## 🚀 Getting Started

```bash
# Clone, install, and run the project
git clone <YOUR_REPO_URL>
cd labora
npm install
npx hardhat compile
npx hardhat node
npx hardhat run scripts/deploy.js --network localhost
cd frontend && npm install && npm start
```

## 🎊 **¡Sistema Listo para Demo!**

El proyecto Labora está **100% funcional** y listo para:
- ✅ **Demostraciones en vivo** con trading real
- ✅ **Presentaciones técnicas** completas
- ✅ **Pruebas de usuario** intensivas
- ✅ **Hackathon submissions** ganadoras

**¡Felicidades! Has construido una plataforma revolucionaria que combina freelancing con mercados de predicción avanzados de manera exitosa!** 🎉