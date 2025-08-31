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
  resolver: string;
  description: string;
  requirements: string;
  deliverables: string;
  rewardAmount: string;
  state: number;
  successPrice: number;
  failurePrice: number;
  successBalance?: string;
  failureBalance?: string;
  successPotentialValue?: string;
  failurePotentialValue?: string;
  totalInvested?: string;
  currentValue?: string;
  pnl?: string;
  pnlPercentage?: string;
}

// Declarar tipos globales para MetaMask
declare global {
  interface Window {
    ethereum?: any;
  }
}

function App() {
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
  const [account, setAccount] = useState<string>('');
  const [balance, setBalance] = useState<string>('0');
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [networkCorrect, setNetworkCorrect] = useState(false);

  // Formulario para crear mercado
  const [newMarketForm, setNewMarketForm] = useState({
    description: '',
    requirements: '',
    deliverables: '',
    rewardAmount: '',
    resolver: ''
  });

  useEffect(() => {
    checkIfWalletIsConnected();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkIfWalletIsConnected = async () => {
    try {
      if (window.ethereum) {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' });
        
        if (accounts.length > 0) {
          await connectWallet();
        }
      } else {
        console.log('MetaMask no está instalado');
      }
    } catch (error) {
      console.error('Error verificando wallet:', error);
    }
  };

  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert('Por favor instala MetaMask para usar esta aplicación');
        return;
      }

      setLoading(true);
      
      // Solicitar acceso a las cuentas
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });
      
      if (accounts.length === 0) {
        throw new Error('No se seleccionó ninguna cuenta');
      }

      // Crear provider y signer de MetaMask
      const web3Provider = new ethers.BrowserProvider(window.ethereum);
      const web3Signer = await web3Provider.getSigner();
      const address = await web3Signer.getAddress();
      
      setProvider(web3Provider);
      setSigner(web3Signer);
      setAccount(address);
      setIsConnected(true);

      // Verificar red
      await checkAndSwitchNetwork();
      
      // Obtener balance de TUSDC
      await updateBalance(address);
      
      // Cargar mercados
      await loadMarkets();
      
      console.log('Conectado con:', address);
      
    } catch (error: any) {
      console.error('Error conectando wallet:', error);
      alert('Error conectando con MetaMask: ' + (error?.message || 'Error desconocido'));
    }
    setLoading(false);
  };

  const checkAndSwitchNetwork = async () => {
    try {
      if (!window.ethereum) return;

      const chainId = await window.ethereum.request({ method: 'eth_chainId' });
      const targetChainId = '0x7A69'; // 31337 en hexadecimal (Hardhat local)
      
      if (chainId !== targetChainId) {
        try {
          // Intentar cambiar a la red local
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: targetChainId }],
          });
          setNetworkCorrect(true);
        } catch (switchError: any) {
          // Si la red no existe, agregarla
          if (switchError.code === 4902) {
            try {
              await window.ethereum.request({
                method: 'wallet_addEthereumChain',
                params: [
                  {
                    chainId: targetChainId,
                    chainName: 'Hardhat Local',
                    nativeCurrency: {
                      name: 'ETH',
                      symbol: 'ETH',
                      decimals: 18,
                    },
                    rpcUrls: ['http://127.0.0.1:8545'],
                    blockExplorerUrls: null,
                  },
                ],
              });
              setNetworkCorrect(true);
            } catch (addError) {
              console.error('Error agregando red:', addError);
              alert('Por favor cambia manualmente a la red Hardhat Local en MetaMask');
            }
          } else {
            console.error('Error cambiando red:', switchError);
            alert('Por favor cambia manualmente a la red Hardhat Local en MetaMask');
          }
        }
      } else {
        setNetworkCorrect(true);
      }
    } catch (error) {
      console.error('Error verificando red:', error);
    }
  };

  const updateBalance = async (address: string) => {
    try {
      if (!provider) return;
      
      const tokenContract = new ethers.Contract(
        CONFIG.TOKENS.TUSDC.address, 
        TestERC20ABI.abi, 
        provider
      );
      const balance = await tokenContract.balanceOf(address);
      setBalance(ethers.formatUnits(balance, 6));
    } catch (error) {
      console.error('Error obteniendo balance:', error);
    }
  };

  const disconnectWallet = () => {
    setProvider(null);
    setSigner(null);
    setAccount('');
    setBalance('0');
    setIsConnected(false);
    setNetworkCorrect(false);
    setMarkets([]);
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
        const requirements = await taskMarket.requirements();
        const deliverables = await taskMarket.deliverables();
        
        // Obtener resolver del mercado
        const marketResolver = await taskMarket.resolver();
        
        // Obtener balances de tokens si hay cuenta conectada
        let successBalance = '0';
        let failureBalance = '0';
        let successPotentialValue = '0';
        let failurePotentialValue = '0';
        let totalInvested = '0';
        let currentValue = '0';
        let pnl = '0';
        let pnlPercentage = '0';
        
        if (account && state === 1) { // Solo en estado WorkInProgress
          try {
            const successToken = await taskMarket.successToken();
            const failureToken = await taskMarket.failureToken();
            
            const SuccessTokenContract = new ethers.Contract(
              successToken,
              ['function balanceOf(address) view returns (uint256)'],
              provider
            );
            const FailureTokenContract = new ethers.Contract(
              failureToken,
              ['function balanceOf(address) view returns (uint256)'],
              provider
            );
            
            const successBal = await SuccessTokenContract.balanceOf(account);
            const failureBal = await FailureTokenContract.balanceOf(account);
            
            successBalance = ethers.formatUnits(successBal, 18);
            failureBalance = ethers.formatUnits(failureBal, 18);
            
            // Calcular valor potencial de venta para cada tipo de token
            if (Number(successBalance) > 0) {
              const sellPrice = await taskMarket.calculateTokenSellPrice(
                ethers.parseUnits(successBalance, 18),
                true
              );
              successPotentialValue = ethers.formatUnits(sellPrice, 6);
            }
            
            if (Number(failureBalance) > 0) {
              const sellPrice = await taskMarket.calculateTokenSellPrice(
                ethers.parseUnits(failureBalance, 18),
                false
              );
              failurePotentialValue = ethers.formatUnits(sellPrice, 6);
            }
            
            // Calcular P&L aproximado
            if (Number(successBalance) > 0 || Number(failureBalance) > 0) {
              const successValue = Number(successPotentialValue);
              const failureValue = Number(failurePotentialValue);
              currentValue = (successValue + failureValue).toFixed(2);
              
              // Aproximación del costo inicial basado en tokens * precio promedio
              const avgSuccessPrice = 50; // Precio inicial aproximado
              const avgFailurePrice = 50;
              const successCost = Number(successBalance) * avgSuccessPrice / 100;
              const failureCost = Number(failureBalance) * avgFailurePrice / 100;
              totalInvested = (successCost + failureCost).toFixed(2);
              
              const pnlValue = Number(currentValue) - Number(totalInvested);
              pnl = pnlValue.toFixed(2);
              pnlPercentage = Number(totalInvested) > 0 ? ((pnlValue / Number(totalInvested)) * 100).toFixed(1) : '0';
            }
          } catch (error) {
            console.error('Error obteniendo balances:', error);
          }
        }
        
        newMarkets.push({
          id: i,
          address: marketInfo.marketAddress,
          client: marketInfo.client,
          resolver: marketResolver,
          description: marketInfo.description,
          requirements,
          deliverables,
          rewardAmount: ethers.formatUnits(marketInfo.rewardAmount, 6),
          state: Number(state),
          successPrice: Number(successPrice),
          failurePrice: Number(failurePrice),
          successBalance,
          failureBalance,
          successPotentialValue,
          failurePotentialValue,
          totalInvested,
          currentValue,
          pnl,
          pnlPercentage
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
        newMarketForm.requirements,
        newMarketForm.deliverables,
        newMarketForm.resolver,
        CONFIG.TOKENS.TUSDC.address,
        rewardAmount
      );
      
      await tx.wait();
      alert('¡Mercado creado exitosamente!');
      
      // Limpiar formulario
      setNewMarketForm({ description: '', requirements: '', deliverables: '', rewardAmount: '', resolver: '' });
      
      // Recargar mercados
      loadMarkets();
    } catch (error: any) {
      console.error('Error creando mercado:', error);
      alert('Error al crear mercado: ' + (error?.message || 'Error desconocido'));
    }
    setLoading(false);
  };

  const fundMarket = async (marketAddress: string) => {
    if (!signer) return;
    
    setLoading(true);
    try {
      const taskMarket = new ethers.Contract(marketAddress, TaskMarketABI.abi, signer);
      const rewardAmount = await taskMarket.rewardAmount();
      
      // Aprobar tokens
      const tokenContract = new ethers.Contract(
        CONFIG.TOKENS.TUSDC.address,
        TestERC20ABI.abi,
        signer
      );
      
      console.log('Aprobando tokens para financiar mercado...');
      const approveTx = await tokenContract.approve(marketAddress, rewardAmount);
      await approveTx.wait();
      console.log('Aprobación completada');
      
      // Financiar mercado
      console.log('Financiando mercado...');
      const fundTx = await taskMarket.fundMarket();
      await fundTx.wait();
      console.log('Financiamiento completado');
      
      alert('¡Mercado financiado exitosamente!');
      await updateBalance(account);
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
    } catch (error: any) {
      console.error('Error aceptando tarea:', error);
      alert('Error al aceptar tarea: ' + (error?.message || 'Error desconocido'));
    }
    setLoading(false);
  };

  const buyTokens = async (marketAddress: string, isSuccess: boolean, amount: string) => {
    if (!signer || !amount) return;
    
    setLoading(true);
    try {
      const taskMarket = new ethers.Contract(marketAddress, TaskMarketABI.abi, signer);
      const amountToSpend = ethers.parseUnits(amount, 6);
      
      // Aprobar tokens
      const tokenContract = new ethers.Contract(
        CONFIG.TOKENS.TUSDC.address,
        TestERC20ABI.abi,
        signer
      );
      
      console.log(`Aprobando ${amount} TUSDC para ${marketAddress}...`);
      const approveTx = await tokenContract.approve(marketAddress, amountToSpend);
      await approveTx.wait();
      console.log('Aprobación completada');
      
      // Comprar tokens
      console.log(`Comprando tokens ${isSuccess ? 'SUCCESS' : 'FAILURE'}...`);
      const tx = isSuccess 
        ? await taskMarket.buySuccess(amountToSpend)
        : await taskMarket.buyFailure(amountToSpend);
      await tx.wait();
      console.log('Compra completada');
      
      alert(`¡Tokens ${isSuccess ? 'SUCCESS' : 'FAILURE'} comprados exitosamente!`);
      
      await updateBalance(account);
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

  const submitWork = async (marketAddress: string, workUrl: string) => {
    if (!signer || !workUrl) return;
    
    setLoading(true);
    try {
      const taskMarket = new ethers.Contract(marketAddress, TaskMarketABI.abi, signer);
      const tx = await taskMarket.submitWork(workUrl);
      await tx.wait();
      
      alert('¡Trabajo entregado exitosamente!');
      loadMarkets();
    } catch (error: any) {
      console.error('Error entregando trabajo:', error);
      alert('Error al entregar trabajo: ' + (error?.message || 'Error desconocido'));
    }
    setLoading(false);
  };

  const resolveMarket = async (marketAddress: string, wasSuccessful: boolean) => {
    if (!signer) return;
    
    setLoading(true);
    try {
      const taskMarket = new ethers.Contract(marketAddress, TaskMarketABI.abi, signer);
      const tx = await taskMarket.resolveMarket(wasSuccessful);
      await tx.wait();
      
      alert(`¡Mercado resuelto como ${wasSuccessful ? 'EXITOSO' : 'FALLIDO'}!`);
      loadMarkets();
    } catch (error: any) {
      console.error('Error resolviendo mercado:', error);
      alert('Error al resolver mercado: ' + (error?.message || 'Error desconocido'));
    }
    setLoading(false);
  };

  const redeemWinnings = async (marketAddress: string) => {
    if (!signer) return;
    
    setLoading(true);
    try {
      const taskMarket = new ethers.Contract(marketAddress, TaskMarketABI.abi, signer);
      const tx = await taskMarket.redeemWinnings();
      await tx.wait();
      
      alert('¡Ganancias reclamadas exitosamente!');
      await updateBalance(account);
      loadMarkets();
    } catch (error: any) {
      console.error('Error reclamando ganancias:', error);
      alert('Error al reclamar ganancias: ' + (error?.message || 'Error desconocido'));
    }
    setLoading(false);
  };

  const exitPosition = async (marketAddress: string) => {
    if (!signer) return;
    
    setLoading(true);
    try {
      const market = markets.find(m => m.address === marketAddress);
      if (!market) return;
      
      const taskMarket = new ethers.Contract(marketAddress, TaskMarketABI.abi, signer);
      
      // Determinar qué tokens tiene el usuario
      const hasSuccess = Number(market.successBalance) > 0;
      const hasFailure = Number(market.failureBalance) > 0;
      
      if (hasSuccess && hasFailure) {
        // Si tiene ambos, preguntar cuál vender
        const choice = window.confirm('Tienes tokens SUCCESS y FAILURE. ¿Quieres salir de SUCCESS? (Cancelar = salir de FAILURE)');
        if (choice) {
          // Vender todos los tokens SUCCESS
          const tokensToSell = ethers.parseUnits(market.successBalance!, 18);
          const tx = await taskMarket.sellSuccess(tokensToSell);
          await tx.wait();
          alert('¡Saliste de tu posición SUCCESS!');
        } else {
          // Vender todos los tokens FAILURE
          const tokensToSell = ethers.parseUnits(market.failureBalance!, 18);
          const tx = await taskMarket.sellFailure(tokensToSell);
          await tx.wait();
          alert('¡Saliste de tu posición FAILURE!');
        }
      } else if (hasSuccess) {
        // Solo tiene SUCCESS, vender todos
        const tokensToSell = ethers.parseUnits(market.successBalance!, 18);
        const tx = await taskMarket.sellSuccess(tokensToSell);
        await tx.wait();
        alert('¡Saliste de tu posición SUCCESS!');
      } else if (hasFailure) {
        // Solo tiene FAILURE, vender todos
        const tokensToSell = ethers.parseUnits(market.failureBalance!, 18);
        const tx = await taskMarket.sellFailure(tokensToSell);
        await tx.wait();
        alert('¡Saliste de tu posición FAILURE!');
      }
      
      await updateBalance(account);
      loadMarkets();
    } catch (error: any) {
      console.error('Error saliendo de posición:', error);
      alert('Error al salir de posición: ' + (error?.message || 'Error desconocido'));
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

  // Función para obtener tokens de prueba
  const getTestTokens = async () => {
    if (!signer || !account) return;
    
    setLoading(true);
    try {
      const tokenContract = new ethers.Contract(
        CONFIG.TOKENS.TUSDC.address,
        TestERC20ABI.abi,
        signer
      );
      
      const mintAmount = ethers.parseUnits("10000", 6); // 10,000 TUSDC
      const tx = await tokenContract.mint(account, mintAmount);
      await tx.wait();
      
      alert('¡10,000 TUSDC tokens de prueba obtenidos!');
      await updateBalance(account);
    } catch (error: any) {
      console.error('Error obteniendo tokens de prueba:', error);
      alert('Error obteniendo tokens: ' + (error?.message || 'Error desconocido'));
    }
    setLoading(false);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>🔮 Labora - Mercado de Predicción Freelance</h1>
        <p>Don't set prices. Let the market discover them.</p>
      </header>

      <div className="container">
        {/* Conexión de wallet */}
        {!isConnected ? (
          <div className="wallet-connection">
            <h3>Conecta tu Wallet</h3>
            <p>Conecta MetaMask para usar Labora</p>
            <button 
              onClick={connectWallet} 
              disabled={loading}
              className="connect-wallet-btn"
            >
              {loading ? 'Conectando...' : '🦊 Conectar MetaMask'}
            </button>
            
            {!window.ethereum && (
              <div className="metamask-warning">
                <p>⚠️ MetaMask no detectado</p>
                <a 
                  href="https://metamask.io/download/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                >
                  Instalar MetaMask
                </a>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Información de cuenta */}
            <div className="account-info-section">
              <h3>✅ Wallet Conectada</h3>
              <div className="account-details">
                <p><strong>Cuenta:</strong> {account}</p>
                <p><strong>Rol:</strong> {getAccountRole(account)}</p>
                <p><strong>Balance TUSDC:</strong> {balance}</p>
                <p><strong>Red:</strong> {networkCorrect ? '✅ Hardhat Local' : '❌ Red incorrecta'}</p>
                
                <div className="wallet-actions">
                  <button onClick={getTestTokens} disabled={loading}>
                    💰 Obtener Tokens de Prueba
                  </button>
                  <button onClick={disconnectWallet}>
                    🔌 Desconectar
                  </button>
                </div>
              </div>
            </div>

            {!networkCorrect && (
              <div className="network-warning">
                <p>⚠️ Por favor cambia a la red Hardhat Local</p>
                <button onClick={checkAndSwitchNetwork}>
                  🔄 Cambiar Red
                </button>
              </div>
            )}

            {networkCorrect && (
              <>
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
                      <textarea
                        placeholder="Requisitos de aceptación del trabajo"
                        value={newMarketForm.requirements}
                        onChange={(e) => setNewMarketForm({...newMarketForm, requirements: e.target.value})}
                        rows={3}
                      />
                    </div>
                    <div className="form-group">
                      <textarea
                        placeholder="Entregables esperados"
                        value={newMarketForm.deliverables}
                        onChange={(e) => setNewMarketForm({...newMarketForm, deliverables: e.target.value})}
                        rows={3}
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
                  <button onClick={loadMarkets} className="refresh-btn" disabled={loading}>
                    🔄 {loading ? 'Actualizando...' : 'Actualizar'}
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
                            {market.requirements && (
                              <>
                                <p><strong>Requisitos:</strong></p>
                                <p className="requirements">{market.requirements}</p>
                              </>
                            )}
                            {market.deliverables && (
                              <>
                                <p><strong>Entregables:</strong></p>
                                <p className="deliverables">{market.deliverables}</p>
                              </>
                            )}
                          </div>
                          
                          <div className="price-display">
                            <div className="price-item success">
                              <span>SUCCESS: {market.successPrice}%</span>
                            </div>
                            <div className="price-item failure">
                              <span>FAILURE: {market.failurePrice}%</span>
                            </div>
                          </div>
                          
                          {/* Mostrar posición activa con P&L */}
                          {market.state === 1 && (Number(market.successBalance) > 0 || Number(market.failureBalance) > 0) && (
                            <div className="position-summary">
                              <h5>📊 Mi Posición Activa</h5>
                              
                              {/* Resumen de P&L */}
                              <div className="pnl-summary">
                                <div className="pnl-item">
                                  <span>Invertido: {market.totalInvested} TUSDC</span>
                                </div>
                                <div className="pnl-item">
                                  <span>Valor Actual: {market.currentValue} TUSDC</span>
                                </div>
                                <div className={`pnl-item ${Number(market.pnl) >= 0 ? 'profit' : 'loss'}`}>
                                  <span>P&L: {Number(market.pnl) >= 0 ? '+' : ''}{market.pnl} TUSDC ({Number(market.pnlPercentage) >= 0 ? '+' : ''}{market.pnlPercentage}%)</span>
                                </div>
                              </div>
                              
                              {/* Detalle de tokens */}
                              <div className="token-details">
                                {Number(market.successBalance) > 0 && (
                                  <div className="balance-item success">
                                    <span>SUCCESS: {Number(market.successBalance).toFixed(2)} tokens</span>
                                    <span className="token-value">Valor: {market.successPotentialValue} TUSDC</span>
                                  </div>
                                )}
                                {Number(market.failureBalance) > 0 && (
                                  <div className="balance-item failure">
                                    <span>FAILURE: {Number(market.failureBalance).toFixed(2)} tokens</span>
                                    <span className="token-value">Valor: {market.failurePotentialValue} TUSDC</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                          
                          <div className="market-actions">
                            {/* Acciones para cliente */}
                            {market.client.toLowerCase() === account.toLowerCase() && market.state === 0 && (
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
                            
                            {/* Entregar trabajo - Solo freelancer asignado */}
                            {getAccountRole(account) === 'freelancer' && market.state === 1 && (
                              <button 
                                onClick={() => {
                                  const workUrl = prompt('URL o descripción del trabajo entregado:');
                                  if (workUrl) submitWork(market.address, workUrl);
                                }}
                                disabled={loading}
                              >
                                📝 Entregar Trabajo
                              </button>
                            )}
                            
                            {/* Trading para todos en estado WorkInProgress */}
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
                                {/* Botón para salir de posición */}
                                {(Number(market.successBalance) > 0 || Number(market.failureBalance) > 0) && (
                                  <div className="position-exit" style={{marginTop: '10px'}}>
                                    <button 
                                      onClick={() => exitPosition(market.address)}
                                      disabled={loading}
                                      className="exit-position-btn"
                                    >
                                      🚪 Salir de Posición
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                            
                            {/* Resolver - Solo resolver asignado en estado Submitted */}
                            {market.resolver.toLowerCase() === account.toLowerCase() && market.state === 2 && (
                              <div className="resolver-section">
                                <h5>⚖️ Resolver Mercado</h5>
                                <div className="resolver-buttons">
                                  <button 
                                    onClick={() => resolveMarket(market.address, true)}
                                    disabled={loading}
                                    className="success-btn"
                                  >
                                    ✅ Marcar como EXITOSO
                                  </button>
                                  <button 
                                    onClick={() => resolveMarket(market.address, false)}
                                    disabled={loading}
                                    className="failure-btn"
                                  >
                                    ❌ Marcar como FALLIDO
                                  </button>
                                </div>
                              </div>
                            )}
                            
                            {/* Reclamar ganancias - Estado Resolved */}
                            {market.state === 3 && (
                              <button 
                                onClick={() => redeemWinnings(market.address)}
                                disabled={loading}
                              >
                                🏆 Reclamar Ganancias
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default App;