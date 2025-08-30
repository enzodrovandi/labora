# Frontend de Labora - Guía de Implementación

## Arquitectura del Frontend

El frontend de Labora debe ser **role-aware** (consciente del rol del usuario) y proporcionar diferentes vistas según el tipo de usuario que esté interactuando con la plataforma.

## Roles y Vistas

### 1. 👤 **Vista de Cliente**
**Funcionalidades principales:**
- Crear nuevas tareas
- Financiar mercados
- Ver sus tareas creadas
- Monitorear progreso de tareas

**Componentes clave:**
```jsx
// Componentes específicos del Cliente
<CreateTaskForm />
<FundMarketButton />
<ClientTaskDashboard />
<TaskProgressTracker />
```

### 2. 👷 **Vista de Freelancer**
**Funcionalidades principales:**
- Explorar tareas disponibles
- Aceptar tareas
- Entregar trabajo completado
- Ver historial de trabajos

**Componentes clave:**
```jsx
// Componentes específicos del Freelancer
<AvailableTasksList />
<AcceptTaskButton />
<SubmitWorkForm />
<FreelancerDashboard />
```

### 3. ⚖️ **Vista de Resolver**
**Funcionalidades principales:**
- Ver tareas pendientes de resolución
- Resolver mercados (exitoso/fallido)
- Historial de resoluciones

**Componentes clave:**
```jsx
// Componentes específicos del Resolver
<PendingResolutionsList />
<ResolveMarketForm />
<ResolverDashboard />
```

### 4. 📈 **Vista Pública/Trader**
**Funcionalidades principales:**
- Ver todos los mercados activos
- Comprar/vender tokens SUCCESS/FAILURE
- Ver precios en tiempo real
- Reclamar ganancias

**Componentes clave:**
```jsx
// Componentes públicos
<MarketBrowser />
<TradingInterface />
<PriceChart />
<RedeemWinningsButton />
```

## Estructura de Componentes Sugerida

```
src/
├── components/
│   ├── common/
│   │   ├── WalletConnector.jsx
│   │   ├── NetworkSelector.jsx
│   │   ├── LoadingSpinner.jsx
│   │   └── ErrorBoundary.jsx
│   ├── client/
│   │   ├── CreateTaskForm.jsx
│   │   ├── FundMarketButton.jsx
│   │   ├── ClientTaskCard.jsx
│   │   └── ClientDashboard.jsx
│   ├── freelancer/
│   │   ├── TaskBrowser.jsx
│   │   ├── AcceptTaskButton.jsx
│   │   ├── SubmitWorkForm.jsx
│   │   └── FreelancerDashboard.jsx
│   ├── resolver/
│   │   ├── PendingResolutions.jsx
│   │   ├── ResolveMarketForm.jsx
│   │   └── ResolverDashboard.jsx
│   └── trading/
│       ├── MarketCard.jsx
│       ├── TradingPanel.jsx
│       ├── PriceDisplay.jsx
│       └── WinningsRedemption.jsx
├── hooks/
│   ├── useContract.js
│   ├── useMarkets.js
│   ├── useWallet.js
│   └── useUserRole.js
├── contexts/
│   ├── Web3Context.jsx
│   ├── ContractsContext.jsx
│   └── UserRoleContext.jsx
├── utils/
│   ├── contracts.js
│   ├── web3.js
│   └── formatting.js
└── pages/
    ├── Dashboard.jsx
    ├── Markets.jsx
    ├── Trading.jsx
    └── Profile.jsx
```

## Lógica de Detección de Roles

```javascript
// hooks/useUserRole.js
import { useEffect, useState } from 'react';
import { useContracts } from '../contexts/ContractsContext';
import { useWallet } from './useWallet';

export const useUserRole = () => {
  const { marketFactory } = useContracts();
  const { address } = useWallet();
  const [roles, setRoles] = useState([]);

  useEffect(() => {
    const detectRoles = async () => {
      if (!address || !marketFactory) return;

      const userRoles = [];

      try {
        // Verificar si es resolver aprobado
        const isResolver = await marketFactory.isResolverApproved(address);
        if (isResolver) userRoles.push('resolver');

        // Verificar si tiene mercados como cliente
        const clientMarkets = await marketFactory.getClientMarkets(address);
        if (clientMarkets.length > 0) userRoles.push('client');

        // Verificar si tiene mercados como freelancer
        const freelancerMarkets = await marketFactory.getFreelancerMarkets(address);
        if (freelancerMarkets.length > 0) userRoles.push('freelancer');

        // Todos pueden ser traders
        userRoles.push('trader');

        setRoles(userRoles);
      } catch (error) {
        console.error('Error detecting user roles:', error);
        setRoles(['trader']); // Fallback: solo trader
      }
    };

    detectRoles();
  }, [address, marketFactory]);

  return roles;
};
```

## Componentes Base Sugeridos

### 1. Dashboard Principal
```jsx
// pages/Dashboard.jsx
import React from 'react';
import { useUserRole } from '../hooks/useUserRole';
import ClientDashboard from '../components/client/ClientDashboard';
import FreelancerDashboard from '../components/freelancer/FreelancerDashboard';
import ResolverDashboard from '../components/resolver/ResolverDashboard';
import TradingDashboard from '../components/trading/TradingDashboard';

const Dashboard = () => {
  const roles = useUserRole();

  return (
    <div className="dashboard">
      <h1>Labora Dashboard</h1>
      
      {/* Pestañas dinámicas basadas en roles */}
      <div className="role-tabs">
        {roles.includes('client') && (
          <TabPanel title="Cliente">
            <ClientDashboard />
          </TabPanel>
        )}
        
        {roles.includes('freelancer') && (
          <TabPanel title="Freelancer">
            <FreelancerDashboard />
          </TabPanel>
        )}
        
        {roles.includes('resolver') && (
          <TabPanel title="Resolver">
            <ResolverDashboard />
          </TabPanel>
        )}
        
        <TabPanel title="Trading" defaultOpen={!roles.includes('client')}>
          <TradingDashboard />
        </TabPanel>
      </div>
    </div>
  );
};
```

### 2. Creación de Tarea (Cliente)
```jsx
// components/client/CreateTaskForm.jsx
import React, { useState } from 'react';
import { useContracts } from '../../contexts/ContractsContext';
import { parseUnits } from 'ethers';

const CreateTaskForm = () => {
  const { marketFactory, supportedTokens } = useContracts();
  const [formData, setFormData] = useState({
    description: '',
    resolver: '',
    rewardToken: '',
    rewardAmount: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const amount = parseUnits(formData.rewardAmount, 6); // Asumiendo USDC (6 decimals)
      
      const tx = await marketFactory.createMarket(
        formData.description,
        formData.resolver,
        formData.rewardToken,
        amount
      );
      
      await tx.wait();
      alert('¡Mercado creado exitosamente!');
      
    } catch (error) {
      console.error('Error creating market:', error);
      alert('Error al crear el mercado');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="create-task-form">
      <h2>Crear Nueva Tarea</h2>
      
      <div className="form-group">
        <label>Descripción de la Tarea:</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({...formData, description: e.target.value})}
          placeholder="Describe la tarea que necesitas completar..."
          required
        />
      </div>
      
      <div className="form-group">
        <label>Resolver:</label>
        <select
          value={formData.resolver}
          onChange={(e) => setFormData({...formData, resolver: e.target.value})}
          required
        >
          <option value="">Seleccionar resolver...</option>
          {/* Cargar lista de resolvers aprobados */}
        </select>
      </div>
      
      <div className="form-group">
        <label>Token de Recompensa:</label>
        <select
          value={formData.rewardToken}
          onChange={(e) => setFormData({...formData, rewardToken: e.target.value})}
          required
        >
          <option value="">Seleccionar token...</option>
          {supportedTokens.map(token => (
            <option key={token.address} value={token.address}>
              {token.symbol}
            </option>
          ))}
        </select>
      </div>
      
      <div className="form-group">
        <label>Cantidad de Recompensa:</label>
        <input
          type="number"
          value={formData.rewardAmount}
          onChange={(e) => setFormData({...formData, rewardAmount: e.target.value})}
          placeholder="1000"
          min="0"
          step="any"
          required
        />
      </div>
      
      <button type="submit" className="submit-btn">
        Crear Mercado
      </button>
    </form>
  );
};
```

### 3. Panel de Trading
```jsx
// components/trading/TradingPanel.jsx
import React, { useState, useEffect } from 'react';
import { formatUnits, parseUnits } from 'ethers';

const TradingPanel = ({ marketAddress, taskMarket }) => {
  const [prices, setPrices] = useState({ success: 50, failure: 50 });
  const [tradeAmount, setTradeAmount] = useState('');
  const [selectedOutcome, setSelectedOutcome] = useState('success');

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const successPrice = await taskMarket.getSuccessPrice();
        const failurePrice = await taskMarket.getFailurePrice();
        
        setPrices({
          success: Number(successPrice),
          failure: Number(failurePrice)
        });
      } catch (error) {
        console.error('Error fetching prices:', error);
      }
    };

    fetchPrices();
    const interval = setInterval(fetchPrices, 5000); // Actualizar cada 5s
    
    return () => clearInterval(interval);
  }, [taskMarket]);

  const handleTrade = async () => {
    try {
      const amount = parseUnits(tradeAmount, 6);
      
      let tx;
      if (selectedOutcome === 'success') {
        tx = await taskMarket.buySuccess(amount);
      } else {
        tx = await taskMarket.buyFailure(amount);
      }
      
      await tx.wait();
      alert('¡Compra realizada exitosamente!');
      setTradeAmount('');
      
    } catch (error) {
      console.error('Error trading:', error);
      alert('Error en la transacción');
    }
  };

  return (
    <div className="trading-panel">
      <h3>Panel de Trading</h3>
      
      <div className="price-display">
        <div className="price-item success">
          <span>SUCCESS</span>
          <span className="price">{prices.success}%</span>
        </div>
        <div className="price-item failure">
          <span>FAILURE</span>
          <span className="price">{prices.failure}%</span>
        </div>
      </div>
      
      <div className="trade-form">
        <div className="outcome-selector">
          <label>
            <input
              type="radio"
              value="success"
              checked={selectedOutcome === 'success'}
              onChange={(e) => setSelectedOutcome(e.target.value)}
            />
            Comprar SUCCESS
          </label>
          <label>
            <input
              type="radio"
              value="failure"
              checked={selectedOutcome === 'failure'}
              onChange={(e) => setSelectedOutcome(e.target.value)}
            />
            Comprar FAILURE
          </label>
        </div>
        
        <div className="amount-input">
          <input
            type="number"
            value={tradeAmount}
            onChange={(e) => setTradeAmount(e.target.value)}
            placeholder="Cantidad a invertir"
            min="0"
            step="any"
          />
          <span className="currency">USDC</span>
        </div>
        
        <button 
          onClick={handleTrade}
          disabled={!tradeAmount || parseFloat(tradeAmount) <= 0}
          className="trade-btn"
        >
          Comprar {selectedOutcome === 'success' ? 'SUCCESS' : 'FAILURE'}
        </button>
      </div>
    </div>
  );
};
```

## Integración con Web3

### Context de Contratos
```javascript
// contexts/ContractsContext.jsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import { ethers } from 'ethers';
import MarketFactoryABI from '../abis/MarketFactory.json';
import TaskMarketABI from '../abis/TaskMarket.json';

const ContractsContext = createContext();

export const useContracts = () => useContext(ContractsContext);

export const ContractsProvider = ({ children }) => {
  const [contracts, setContracts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initContracts = async () => {
      try {
        if (window.ethereum) {
          const provider = new ethers.BrowserProvider(window.ethereum);
          const signer = await provider.getSigner();
          
          // Direcciones de contratos (actualizar según red)
          const ADDRESSES = {
            MarketFactory: process.env.REACT_APP_MARKET_FACTORY_ADDRESS,
          };
          
          const marketFactory = new ethers.Contract(
            ADDRESSES.MarketFactory,
            MarketFactoryABI,
            signer
          );
          
          setContracts({
            marketFactory,
            provider,
            signer
          });
        }
      } catch (error) {
        console.error('Error initializing contracts:', error);
      } finally {
        setLoading(false);
      }
    };

    initContracts();
  }, []);

  return (
    <ContractsContext.Provider value={{ ...contracts, loading }}>
      {children}
    </ContractsContext.Provider>
  );
};
```

## Estilos y UX

### Consideraciones de Diseño
1. **Responsivo**: Funciona en desktop y móvil
2. **Intuitivo**: Navegación clara por roles
3. **Tiempo Real**: Precios actualizados constantemente
4. **Estados de Carga**: Feedback visual durante transacciones
5. **Manejo de Errores**: Mensajes claros de error

### Paleta de Colores Sugerida
```css
:root {
  --success-color: #10B981;
  --failure-color: #EF4444;
  --primary-color: #3B82F6;
  --secondary-color: #6B7280;
  --background: #F9FAFB;
  --card-bg: #FFFFFF;
  --text-primary: #111827;
  --text-secondary: #6B7280;
}
```

## Próximos Pasos para el Frontend

1. **Setup Inicial**: Configurar React/Next.js con las dependencias necesarias
2. **Conexión Web3**: Implementar conexión con wallet (MetaMask, WalletConnect)
3. **ABIs**: Generar y importar ABIs de los contratos
4. **Componentes Base**: Implementar componentes core del sistema
5. **Testing**: Probar integración con contratos en testnet
6. **Optimización**: Performance y UX improvements
7. **Deploy**: Desplegar a producción

El frontend debe ser el punto de entrada amigable que haga que la complejidad de los contratos inteligentes sea invisible para el usuario final.
