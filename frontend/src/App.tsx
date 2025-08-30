import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './App.css';
import { CONFIG, TEST_ACCOUNTS } from './config';
import MarketFactoryABI from './abis/MarketFactory.json';
import TaskMarketABI from './abis/TaskMarket.json';
import TestERC20ABI from './abis/TestERC20.json';

interface Market {
  id: number;
  address: string;
  client: string;
  description: string;
  rewardAmount: string;
  state: number;
  successPrice: number;
  failurePrice: number;
}

function App() {
  const [provider, setProvider] = useState<ethers.JsonRpcProvider | null>(null);
  const [signer, setSigner] = useState<ethers.Signer | null>(null);
  const [account, setAccount] = useState<string>('');
  const [balance, setBalance] = useState<string>('0');
  const [markets, setMarkets] = useState<Market[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [loading, setLoading] = useState(false);

  // Formulario para crear mercado
  const [newMarketForm, setNewMarketForm] = useState({
    description: '',
    rewardAmount: '',
    resolver: ''
  });

  useEffect(() => {
    initializeProvider();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initializeProvider = async () => {
    try {
      const newProvider = new ethers.JsonRpcProvider(CONFIG.NETWORK.rpcUrl);
      setProvider(newProvider);
      
      // Conectar con la primera cuenta por defecto
      if (TEST_ACCOUNTS.length > 0) {
        await connectToAccount(TEST_ACCOUNTS[1].privateKey); // Cliente por defecto
      }
    } catch (error) {
      console.error('Error inicializando provider:', error);
    }
  };

  const connectToAccount = async (privateKey: string) => {
    if (!provider) return;
    
    try {
      // Crear nuevo provider para evitar problemas de nonce
      const freshProvider = new ethers.JsonRpcProvider(CONFIG.NETWORK.rpcUrl);
      const wallet = new ethers.Wallet(privateKey, freshProvider);
      setSigner(wallet);
      setAccount(wallet.address);
      setSelectedAccount(wallet.address);
      
      // Obtener balance de TUSDC
      const tokenContract = new ethers.Contract(
        CONFIG.TOKENS.TUSDC.address, 
        TestERC20ABI.abi, 
        wallet
      );
      const balance = await tokenContract.balanceOf(wallet.address);
      setBalance(ethers.formatUnits(balance, 6));
      
      loadMarkets();
    } catch (error) {
      console.error('Error conectando cuenta:', error);
    }
  };

  const loadMarkets = async () => {
    if (!provider) return;
    
    try {
      const marketFactory = new ethers.Contract(
        CONFIG.CONTRACTS.MarketFactory,
        MarketFactoryABI.abi,
        provider
      );
      
      const marketCount = await marketFactory.marketCount();
      const newMarkets: Market[] = [];
      
      for (let i = 0; i < marketCount; i++) {
        const marketInfo = await marketFactory.getMarketInfo(i);
        const taskMarket = new ethers.Contract(
          marketInfo.marketAddress,
          TaskMarketABI.abi,
          provider
        );
        
        const state = await taskMarket.currentState();
        const successPrice = await taskMarket.getSuccessPrice();
        const failurePrice = await taskMarket.getFailurePrice();
        
        newMarkets.push({
          id: i,
          address: marketInfo.marketAddress,
          client: marketInfo.client,
          description: marketInfo.description,
          rewardAmount: ethers.formatUnits(marketInfo.rewardAmount, 6),
          state: Number(state),
          successPrice: Number(successPrice),
          failurePrice: Number(failurePrice)
        });
      }
      
      setMarkets(newMarkets);
    } catch (error) {
      console.error('Error cargando mercados:', error);
    }
  };

  const createMarket = async () => {
    if (!signer || !newMarketForm.description || !newMarketForm.rewardAmount || !newMarketForm.resolver) {
      alert('Por favor completa todos los campos');
      return;
    }
    
    setLoading(true);
    try {
      const marketFactory = new ethers.Contract(
        CONFIG.CONTRACTS.MarketFactory,
        MarketFactoryABI.abi,
        signer
      );
      
      const rewardAmount = ethers.parseUnits(newMarketForm.rewardAmount, 6);
      
      const tx = await marketFactory.createMarket(
        newMarketForm.description,
        newMarketForm.resolver,
        CONFIG.TOKENS.TUSDC.address,
        rewardAmount
      );
      
      await tx.wait();
      alert('¡Mercado creado exitosamente!');
      
      // Limpiar formulario
      setNewMarketForm({ description: '', rewardAmount: '', resolver: '' });
      
      // Recargar mercados
      loadMarkets();
    } catch (error) {
      console.error('Error creando mercado:', error);
      alert('Error al crear mercado');
    }
    setLoading(false);
  };

  const fundMarket = async (marketAddress: string) => {
    if (!signer) return;
    
    setLoading(true);
    try {
      // Crear conexiones frescas para evitar problemas de nonce
      const freshProvider = new ethers.JsonRpcProvider(CONFIG.NETWORK.rpcUrl);
      const privateKey = TEST_ACCOUNTS.find(acc => acc.address.toLowerCase() === account.toLowerCase())?.privateKey || '';
      const freshSigner = new ethers.Wallet(privateKey, freshProvider);
      
      // Obtener nonce actual
      const currentNonce = await freshProvider.getTransactionCount(freshSigner.address, 'latest');
      console.log(`Nonce actual para ${freshSigner.address}: ${currentNonce}`);
      
      const taskMarket = new ethers.Contract(marketAddress, TaskMarketABI.abi, freshSigner);
      const rewardAmount = await taskMarket.rewardAmount();
      
      // Aprobar tokens con nonce explícito
      const tokenContract = new ethers.Contract(
        CONFIG.TOKENS.TUSDC.address,
        TestERC20ABI.abi,
        freshSigner
      );
      
      console.log('Aprobando tokens para financiar mercado...');
      const approveTx = await tokenContract.approve(marketAddress, rewardAmount, {
        nonce: currentNonce
      });
      await approveTx.wait();
      console.log('Aprobación completada');
      
      // Financiar mercado con nonce incrementado
      console.log('Financiando mercado...');
      const fundTx = await taskMarket.fundMarket({ nonce: currentNonce + 1 });
      await fundTx.wait();
      console.log('Financiamiento completado');
      
      alert('¡Mercado financiado exitosamente!');
      loadMarkets();
    } catch (error: any) {
      console.error('Error financiando mercado:', error);
      alert(`Error al financiar mercado: ${error?.message || error}`);
    }
    setLoading(false);
  };

  const acceptTask = async (marketAddress: string) => {
    if (!signer) return;
    
    setLoading(true);
    try {
      const taskMarket = new ethers.Contract(marketAddress, TaskMarketABI.abi, signer);
      const tx = await taskMarket.acceptTask();
      await tx.wait();
      
      alert('¡Tarea aceptada exitosamente!');
      loadMarkets();
    } catch (error) {
      console.error('Error aceptando tarea:', error);
      alert('Error al aceptar tarea');
    }
    setLoading(false);
  };

  const buyTokens = async (marketAddress: string, isSuccess: boolean, amount: string) => {
    if (!signer || !amount) return;
    
    setLoading(true);
    try {
      // Crear conexiones frescas para evitar problemas de nonce
      const freshProvider = new ethers.JsonRpcProvider(CONFIG.NETWORK.rpcUrl);
      const privateKey = TEST_ACCOUNTS.find(acc => acc.address.toLowerCase() === account.toLowerCase())?.privateKey || '';
      const freshSigner = new ethers.Wallet(privateKey, freshProvider);
      
      // Obtener nonce actual
      const currentNonce = await freshProvider.getTransactionCount(freshSigner.address, 'latest');
      console.log(`Nonce actual para ${freshSigner.address}: ${currentNonce}`);
      
      const taskMarket = new ethers.Contract(marketAddress, TaskMarketABI.abi, freshSigner);
      const amountToSpend = ethers.parseUnits(amount, 6);
      
      // Aprobar tokens con nonce explícito
      const tokenContract = new ethers.Contract(
        CONFIG.TOKENS.TUSDC.address,
        TestERC20ABI.abi,
        freshSigner
      );
      
      console.log(`Aprobando ${amount} TUSDC para ${marketAddress}...`);
      const approveTx = await tokenContract.approve(marketAddress, amountToSpend, {
        nonce: currentNonce
      });
      await approveTx.wait();
      console.log('Aprobación completada');
      
      // Comprar tokens con nonce incrementado
      console.log(`Comprando tokens ${isSuccess ? 'SUCCESS' : 'FAILURE'}...`);
      const tx = isSuccess 
        ? await taskMarket.buySuccess(amountToSpend, { nonce: currentNonce + 1 })
        : await taskMarket.buyFailure(amountToSpend, { nonce: currentNonce + 1 });
      await tx.wait();
      console.log('Compra completada');
      
      alert(`¡Tokens ${isSuccess ? 'SUCCESS' : 'FAILURE'} comprados exitosamente!`);
      
      // Esperar un momento y luego recargar para asegurar que se vean los cambios
      setTimeout(() => {
        loadMarkets();
      }, 1000);
    } catch (error: any) {
      console.error('Error comprando tokens:', error);
      alert(`Error al comprar tokens: ${error?.message || error}`);
    }
    setLoading(false);
  };

  const getStateText = (state: number) => {
    const states = ['Abierto', 'En Progreso', 'Entregado', 'Resuelto'];
    return states[state] || 'Desconocido';
  };

  const getAccountRole = (address: string) => {
    const account = TEST_ACCOUNTS.find(acc => acc.address.toLowerCase() === address.toLowerCase());
    return account?.role || 'trader';
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>🔮 Labora - Mercado de Predicción Freelance</h1>
        <p>Don't set prices. Let the market discover them.</p>
      </header>

      <div className="container">
        {/* Selector de cuenta */}
        <div className="account-selector">
          <h3>Seleccionar Cuenta</h3>
          <div className="accounts-grid">
            {TEST_ACCOUNTS.map((acc) => (
              <button
                key={acc.address}
                onClick={() => connectToAccount(acc.privateKey)}
                className={`account-btn ${selectedAccount === acc.address ? 'active' : ''}`}
              >
                <div><strong>{acc.role.toUpperCase()}</strong></div>
                <div>{acc.address.slice(0, 6)}...{acc.address.slice(-4)}</div>
              </button>
            ))}
          </div>
          {account && (
            <div className="account-info">
              <p><strong>Cuenta actual:</strong> {account}</p>
              <p><strong>Rol:</strong> {getAccountRole(account)}</p>
              <p><strong>Balance TUSDC:</strong> {balance}</p>
            </div>
          )}
        </div>

        {/* Crear nuevo mercado */}
        {getAccountRole(account) === 'client' && (
          <div className="create-market">
            <h3>📦 Crear Nuevo Mercado</h3>
            <div className="form-group">
              <input
                type="text"
                placeholder="Descripción de la tarea"
                value={newMarketForm.description}
                onChange={(e) => setNewMarketForm({...newMarketForm, description: e.target.value})}
              />
            </div>
            <div className="form-group">
              <input
                type="number"
                placeholder="Cantidad de recompensa (TUSDC)"
                value={newMarketForm.rewardAmount}
                onChange={(e) => setNewMarketForm({...newMarketForm, rewardAmount: e.target.value})}
              />
            </div>
            <div className="form-group">
              <select
                value={newMarketForm.resolver}
                onChange={(e) => setNewMarketForm({...newMarketForm, resolver: e.target.value})}
              >
                <option value="">Seleccionar resolver</option>
                {TEST_ACCOUNTS.filter(acc => acc.role === 'resolver').map(acc => (
                  <option key={acc.address} value={acc.address}>
                    {acc.role.toUpperCase()} - {acc.address.slice(0, 6)}...{acc.address.slice(-4)}
                  </option>
                ))}
              </select>
            </div>
            <button onClick={createMarket} disabled={loading}>
              {loading ? 'Creando...' : 'Crear Mercado'}
            </button>
          </div>
        )}

        {/* Lista de mercados */}
        <div className="markets-section">
          <h3>📈 Mercados Activos</h3>
          <button onClick={() => {
            console.log('🔄 Actualizando mercados...');
            loadMarkets();
          }} className="refresh-btn">
            🔄 Actualizar
          </button>
          
          {markets.length === 0 ? (
            <p>No hay mercados disponibles</p>
          ) : (
            <div className="markets-grid">
              {markets.map((market) => (
                <div key={market.id} className="market-card">
                  <h4>{market.description}</h4>
                  <div className="market-info">
                    <p><strong>ID:</strong> {market.id}</p>
                    <p><strong>Cliente:</strong> {market.client.slice(0, 6)}...{market.client.slice(-4)}</p>
                    <p><strong>Recompensa:</strong> {market.rewardAmount} TUSDC</p>
                    <p><strong>Estado:</strong> {getStateText(market.state)}</p>
                  </div>
                  
                  <div className="price-display">
                    <div className="price-item success">
                      <span>SUCCESS: {market.successPrice}%</span>
                    </div>
                    <div className="price-item failure">
                      <span>FAILURE: {market.failurePrice}%</span>
                    </div>
                  </div>
                  
                  <div className="market-actions">
                    {/* Acciones para cliente */}
                    {getAccountRole(account) === 'client' && market.client.toLowerCase() === account.toLowerCase() && market.state === 0 && (
                      <button onClick={() => fundMarket(market.address)} disabled={loading}>
                        💸 Financiar Mercado
                      </button>
                    )}
                    
                    {/* Acciones para freelancer */}
                    {getAccountRole(account) === 'freelancer' && market.state === 0 && (
                      <button onClick={() => acceptTask(market.address)} disabled={loading}>
                        👷 Aceptar Tarea
                      </button>
                    )}
                    
                    {/* Trading para todos */}
                    {market.state === 1 && (
                      <div className="trading-section">
                        <h5>Trading</h5>
                        <div className="trading-buttons">
                          <button 
                            onClick={() => {
                              const amount = prompt('Cantidad a invertir en SUCCESS (TUSDC):');
                              if (amount) buyTokens(market.address, true, amount);
                            }}
                            disabled={loading}
                          >
                            📈 Comprar SUCCESS
                          </button>
                          <button 
                            onClick={() => {
                              const amount = prompt('Cantidad a invertir en FAILURE (TUSDC):');
                              if (amount) buyTokens(market.address, false, amount);
                            }}
                            disabled={loading}
                          >
                            📉 Comprar FAILURE
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;