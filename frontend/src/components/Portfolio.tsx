import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './Portfolio.css';

interface TokenPosition {
  marketId: string;
  marketAddress: string;
  marketDescription: string;
  successTokens: string;
  failureTokens: string;
  successValue: string;
  failureValue: string;
  totalInvested: string;
  currentValue: string;
  pnl: string;
  pnlPercentage: string;
  successPrice: number;
  failurePrice: number;
  marketState: number;
}

interface PortfolioSummary {
  totalInvested: string;
  currentValue: string;
  totalPnl: string;
  totalPnlPercentage: string;
  activePositions: number;
  realizedPnl: string;
  winRate: string;
}

interface PortfolioProps {
  account: string;
  provider: ethers.BrowserProvider | null;
  markets: any[];
  onRefresh: () => void;
}

export const Portfolio: React.FC<PortfolioProps> = ({ 
  account, 
  provider, 
  markets, 
  onRefresh 
}) => {
  const [positions, setPositions] = useState<TokenPosition[]>([]);
  const [summary, setSummary] = useState<PortfolioSummary>({
    totalInvested: '0',
    currentValue: '0',
    totalPnl: '0',
    totalPnlPercentage: '0',
    activePositions: 0,
    realizedPnl: '0',
    winRate: '0'
  });
  const [loading, setLoading] = useState(false);
  const [selectedTimeframe, setSelectedTimeframe] = useState('all');

  useEffect(() => {
    if (account && provider && markets.length > 0) {
      calculatePortfolio();
    }
  }, [account, provider, markets]);

  const calculatePortfolio = async () => {
    setLoading(true);
    try {
      const userPositions: TokenPosition[] = [];
      let totalInvested = 0;
      let currentValue = 0;
      let activePositions = 0;

      for (const market of markets) {
        const hasSuccessTokens = Number(market.successBalance || '0') > 0;
        const hasFailureTokens = Number(market.failureBalance || '0') > 0;

        if (hasSuccessTokens || hasFailureTokens) {
          // Calcular valor aproximado invertido (usando precios promedio históricos)
          const successInvestment = Number(market.successBalance || '0') * 0.5; // Precio promedio estimado
          const failureInvestment = Number(market.failureBalance || '0') * 0.5;
          const invested = successInvestment + failureInvestment;

          // Valor actual basado en precios de venta actuales
          const successCurrentValue = Number(market.successPotentialValue || '0');
          const failureCurrentValue = Number(market.failurePotentialValue || '0');
          const current = successCurrentValue + failureCurrentValue;

          const pnl = current - invested;
          const pnlPercentage = invested > 0 ? (pnl / invested) * 100 : 0;

          userPositions.push({
            marketId: market.id.toString(),
            marketAddress: market.address,
            marketDescription: market.description,
            successTokens: market.successBalance || '0',
            failureTokens: market.failureBalance || '0',
            successValue: market.successPotentialValue || '0',
            failureValue: market.failurePotentialValue || '0',
            totalInvested: invested.toFixed(2),
            currentValue: current.toFixed(2),
            pnl: pnl.toFixed(2),
            pnlPercentage: pnlPercentage.toFixed(1),
            successPrice: market.successPrice || 50,
            failurePrice: market.failurePrice || 50,
            marketState: market.state || 0
          });

          totalInvested += invested;
          currentValue += current;
          if (market.state === 1) activePositions++;
        }
      }

      const totalPnl = currentValue - totalInvested;
      const totalPnlPercentage = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;

      setPositions(userPositions);
      setSummary({
        totalInvested: totalInvested.toFixed(2),
        currentValue: currentValue.toFixed(2),
        totalPnl: totalPnl.toFixed(2),
        totalPnlPercentage: totalPnlPercentage.toFixed(1),
        activePositions,
        realizedPnl: '0', // TODO: Implementar seguimiento de ganancias realizadas
        winRate: '0' // TODO: Calcular tasa de éxito
      });

    } catch (error) {
      console.error('Error calculando portfolio:', error);
    }
    setLoading(false);
  };

  const getStateText = (state: number) => {
    const states = ['Abierto', 'En Progreso', 'Entregado', 'Resuelto'];
    return states[state] || 'Desconocido';
  };

  const getPnlColor = (pnl: string) => {
    const value = Number(pnl);
    if (value > 0) return 'var(--success-color)';
    if (value < 0) return 'var(--failure-color)';
    return 'var(--text-secondary)';
  };

  return (
    <div className="portfolio-container">
      {/* Header del Portfolio */}
      <div className="portfolio-header card-base">
        <div className="portfolio-title">
          <h2>💼 Mi Portfolio</h2>
          <button onClick={onRefresh} disabled={loading} className="refresh-btn">
            🔄 {loading ? 'Actualizando...' : 'Actualizar'}
          </button>
        </div>

        {/* Resumen General */}
        <div className="portfolio-summary">
          <div className="summary-grid">
            <div className="summary-item">
              <div className="summary-label">Total Invertido</div>
              <div className="summary-value">{summary.totalInvested} TUSDC</div>
            </div>
            <div className="summary-item">
              <div className="summary-label">Valor Actual</div>
              <div className="summary-value">{summary.currentValue} TUSDC</div>
            </div>
            <div className="summary-item">
              <div className="summary-label">P&L Total</div>
              <div 
                className="summary-value pnl-value" 
                style={{ color: getPnlColor(summary.totalPnl) }}
              >
                {Number(summary.totalPnl) >= 0 ? '+' : ''}{summary.totalPnl} TUSDC
                <span className="pnl-percentage">
                  ({Number(summary.totalPnlPercentage) >= 0 ? '+' : ''}{summary.totalPnlPercentage}%)
                </span>
              </div>
            </div>
            <div className="summary-item">
              <div className="summary-label">Posiciones Activas</div>
              <div className="summary-value">{summary.activePositions}</div>
            </div>
          </div>
        </div>

        {/* Filtros de timeframe */}
        <div className="portfolio-filters">
          <div className="filter-buttons">
            {['all', '24h', '7d', '30d'].map(timeframe => (
              <button
                key={timeframe}
                className={`filter-btn ${selectedTimeframe === timeframe ? 'active' : ''}`}
                onClick={() => setSelectedTimeframe(timeframe)}
              >
                {timeframe === 'all' ? 'Todo' : timeframe.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Lista de Posiciones */}
      <div className="positions-section card-base">
        <h3>📊 Posiciones Activas</h3>
        
        {positions.length === 0 ? (
          <div className="empty-portfolio">
            <div className="empty-icon">📈</div>
            <h4>No tienes posiciones activas</h4>
            <p>Comienza a hacer trading en los mercados disponibles para ver tu portfolio aquí.</p>
          </div>
        ) : (
          <div className="positions-grid">
            {positions.map((position, index) => (
              <div key={position.marketId} className="position-card">
                {/* Header de la posición */}
                <div className="position-header">
                  <h4 className="position-title">
                    {position.marketDescription.slice(0, 50)}...
                  </h4>
                  <div className={`market-state state-${position.marketState}`}>
                    {getStateText(position.marketState)}
                  </div>
                </div>

                {/* Precios actuales */}
                <div className="position-prices">
                  <div className="price-item success">
                    <span className="price-label">SUCCESS</span>
                    <span className="price-value">{position.successPrice}%</span>
                  </div>
                  <div className="price-item failure">
                    <span className="price-label">FAILURE</span>
                    <span className="price-value">{position.failurePrice}%</span>
                  </div>
                </div>

                {/* Holdings de tokens */}
                <div className="token-holdings">
                  {Number(position.successTokens) > 0 && (
                    <div className="holding-item success">
                      <div className="holding-info">
                        <span className="holding-type">SUCCESS</span>
                        <span className="holding-amount">
                          {Number(position.successTokens).toFixed(2)} tokens
                        </span>
                      </div>
                      <div className="holding-value">
                        {position.successValue} TUSDC
                      </div>
                    </div>
                  )}
                  
                  {Number(position.failureTokens) > 0 && (
                    <div className="holding-item failure">
                      <div className="holding-info">
                        <span className="holding-type">FAILURE</span>
                        <span className="holding-amount">
                          {Number(position.failureTokens).toFixed(2)} tokens
                        </span>
                      </div>
                      <div className="holding-value">
                        {position.failureValue} TUSDC
                      </div>
                    </div>
                  )}
                </div>

                {/* P&L de la posición */}
                <div className="position-pnl">
                  <div className="pnl-row">
                    <span>Invertido:</span>
                    <span>{position.totalInvested} TUSDC</span>
                  </div>
                  <div className="pnl-row">
                    <span>Valor Actual:</span>
                    <span>{position.currentValue} TUSDC</span>
                  </div>
                  <div className="pnl-row pnl-total">
                    <span>P&L:</span>
                    <span style={{ color: getPnlColor(position.pnl) }}>
                      {Number(position.pnl) >= 0 ? '+' : ''}{position.pnl} TUSDC
                      <span className="pnl-percentage">
                        ({Number(position.pnlPercentage) >= 0 ? '+' : ''}{position.pnlPercentage}%)
                      </span>
                    </span>
                  </div>
                </div>

                {/* Acciones rápidas */}
                <div className="position-actions">
                  <button className="action-btn view-btn">
                    👁️ Ver Mercado
                  </button>
                  {position.marketState === 1 && (
                    <button className="action-btn exit-btn">
                      🚪 Salir
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Analytics adicionales */}
      <div className="portfolio-analytics card-base">
        <h3>📈 Analytics</h3>
        <div className="analytics-grid">
          <div className="analytics-item">
            <div className="analytics-title">Distribución de Posiciones</div>
            <div className="distribution-chart">
              {/* Aquí podrías agregar un gráfico simple */}
              <div className="distribution-item success">
                <div className="distribution-label">SUCCESS Tokens</div>
                <div className="distribution-bar">
                  <div 
                    className="distribution-fill success" 
                    style={{ 
                      width: `${positions.reduce((acc, p) => acc + Number(p.successTokens), 0) > 0 ? '60%' : '0%'}` 
                    }}
                  ></div>
                </div>
              </div>
              <div className="distribution-item failure">
                <div className="distribution-label">FAILURE Tokens</div>
                <div className="distribution-bar">
                  <div 
                    className="distribution-fill failure" 
                    style={{ 
                      width: `${positions.reduce((acc, p) => acc + Number(p.failureTokens), 0) > 0 ? '40%' : '0%'}` 
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <div className="analytics-item">
            <div className="analytics-title">Mejor/Peor Posición</div>
            <div className="best-worst">
              {positions.length > 0 && (
                <>
                  <div className="best-position">
                    <span>🏆 Mejor:</span>
                    <span style={{ color: 'var(--success-color)' }}>
                      +{Math.max(...positions.map(p => Number(p.pnlPercentage))).toFixed(1)}%
                    </span>
                  </div>
                  <div className="worst-position">
                    <span>📉 Peor:</span>
                    <span style={{ color: 'var(--failure-color)' }}>
                      {Math.min(...positions.map(p => Number(p.pnlPercentage))).toFixed(1)}%
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Portfolio;
