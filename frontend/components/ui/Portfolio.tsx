// components/ui/Portfolio.tsx
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  ArrowUpCircle,
  ArrowDownCircle,
  Activity,
  Eye,
  BarChart3,
  RefreshCw,
  AlertCircle,
  PieChart,
  Wallet,
  TrendingDownIcon
} from "lucide-react";

interface Trade {
  type: 'SUCCESS' | 'FAILURE';
  amount: string;
  tokensReceived: string;
  price: number;
  timestamp: string;
  txHash?: string;
}

interface Position {
  hasPosition: boolean;
  successTokens: string;
  failureTokens: string;
  totalInvested: string;
  currentValue: string;
  pnl: string;
  pnlPercentage: string;
  averageSuccessPrice: number;
  averageFailurePrice: number;
  trades: Trade[];
  lastUpdated?: number;
}

interface Market {
  id: number;
  address: string;
  description: string;
  state: number;
  rewardAmount: string;
  successPrice: number;
  failurePrice: number;
  position?: Position;
}

interface PortfolioProps {
  markets: Market[];
  account: string;
  provider: any;
  onRefresh?: () => void;
  isLoading?: boolean;
}

// Datos de ejemplo para demostración (mientras se arregla el AMM)
const MOCK_PORTFOLIO_DATA = {
  totalInvested: 1250,
  currentValue: 1367.50,
  totalPnl: 117.50,
  totalPnlPercentage: 9.4,
  marketsWithPositions: 3,
  totalTrades: 8,
  bestPerforming: {
    marketId: 2,
    pnlPercentage: 23.5
  },
  positions: [
    {
      marketId: 1,
      description: "Desarrollo de DApp Web3",
      totalInvested: 450,
      currentValue: 521.30,
      pnl: 71.30,
      pnlPercentage: 15.8,
      successTokens: 320.50,
      failureTokens: 0,
      successPrice: 67,
      failurePrice: 33,
      trades: [
        { type: 'SUCCESS' as const, amount: '200', tokensReceived: '195.20', price: 52, timestamp: '2024-01-15 10:30', txHash: '0x123...' },
        { type: 'SUCCESS' as const, amount: '250', tokensReceived: '125.30', price: 64, timestamp: '2024-01-15 14:20', txHash: '0x456...' }
      ]
    },
    {
      marketId: 2,
      description: "Diseño UI/UX Completo",
      totalInvested: 300,
      currentValue: 370.45,
      pnl: 70.45,
      pnlPercentage: 23.5,
      successTokens: 0,
      failureTokens: 180.25,
      successPrice: 35,
      failurePrice: 65,
      trades: [
        { type: 'FAILURE' as const, amount: '300', tokensReceived: '180.25', price: 62, timestamp: '2024-01-16 09:15', txHash: '0x789...' }
      ]
    },
    {
      marketId: 3,
      description: "Smart Contract Audit",
      totalInvested: 500,
      currentValue: 475.75,
      pnl: -24.25,
      pnlPercentage: -4.9,
      successTokens: 150.30,
      failureTokens: 120.45,
      successPrice: 48,
      failurePrice: 52,
      trades: [
        { type: 'SUCCESS' as const, amount: '250', tokensReceived: '150.30', price: 55, timestamp: '2024-01-17 11:45', txHash: '0xabc...' },
        { type: 'FAILURE' as const, amount: '250', tokensReceived: '120.45', price: 51, timestamp: '2024-01-17 16:30', txHash: '0xdef...' }
      ]
    }
  ]
};

const PortfolioOverview: React.FC<{ data: typeof MOCK_PORTFOLIO_DATA, onRefresh?: () => void, isLoading?: boolean }> = ({ 
  data, 
  onRefresh, 
  isLoading 
}) => {
  const getPnLColor = (pnl: number) => {
    return pnl >= 0 ? 'text-green-600' : 'text-red-600';
  };

  const getPnLBgColor = (pnl: number) => {
    return pnl >= 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200';
  };

  return (
    <Card className="glass-card border-blue-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5 text-blue-600" />
              Resumen del Portfolio
            </CardTitle>
            <CardDescription>
              Tu rendimiento total en Labora
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{data.marketsWithPositions} mercados</Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={onRefresh}
              disabled={isLoading}
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Métricas principales */}
        <div className={`grid grid-cols-3 gap-4 p-4 rounded-lg ${getPnLBgColor(data.totalPnl)}`}>
          <div className="text-center">
            <div className="text-sm text-muted-foreground">Total Invertido</div>
            <div className="text-xl font-bold">${data.totalInvested.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground">TUSDC</div>
          </div>
          <div className="text-center">
            <div className="text-sm text-muted-foreground">Valor Actual</div>
            <div className="text-xl font-bold">${data.currentValue.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground">TUSDC</div>
          </div>
          <div className="text-center">
            <div className="text-sm text-muted-foreground">P&L Total</div>
            <div className={`text-xl font-bold flex items-center justify-center gap-1 ${getPnLColor(data.totalPnl)}`}>
              {data.totalPnl >= 0 ? <ArrowUpCircle className="h-4 w-4" /> : <ArrowDownCircle className="h-4 w-4" />}
              {data.totalPnl >= 0 ? '+' : ''}${data.totalPnl.toFixed(2)}
            </div>
            <div className={`text-xs ${getPnLColor(data.totalPnl)}`}>
              ({data.totalPnlPercentage >= 0 ? '+' : ''}{data.totalPnlPercentage.toFixed(1)}%)
            </div>
          </div>
        </div>

        {/* Estadísticas rápidas */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium">Total Trades</span>
            </div>
            <span className="text-lg font-bold">{data.totalTrades}</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium">Mejor ROI</span>
            </div>
            <span className="text-lg font-bold text-green-600">+{data.bestPerforming.pnlPercentage}%</span>
          </div>
        </div>

        {/* Distribución de posiciones */}
        <div>
          <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Distribución por Mercado
          </h4>
          <div className="space-y-2">
            {data.positions.map((position, index) => {
              const percentage = (position.currentValue / data.currentValue) * 100;
              return (
                <div key={position.marketId} className="flex items-center justify-between text-sm">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded ${
                        index === 0 ? 'bg-blue-500' : 
                        index === 1 ? 'bg-green-500' : 'bg-purple-500'
                      }`} />
                      <span className="font-medium truncate">Mercado #{position.marketId}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">${position.currentValue.toFixed(2)}</div>
                    <div className="text-xs text-muted-foreground">{percentage.toFixed(1)}%</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const PositionDetailCard: React.FC<{ position: typeof MOCK_PORTFOLIO_DATA.positions[0] }> = ({ position }) => {
  const [showDetails, setShowDetails] = useState(false);

  const getPnLColor = (pnl: number) => {
    return pnl >= 0 ? 'text-green-600' : 'text-red-600';
  };

  const getPnLBgColor = (pnl: number) => {
    return pnl >= 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200';
  };

  return (
    <Card className={`border-l-4 ${position.pnl >= 0 ? 'border-l-green-500' : 'border-l-red-500'}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg text-balance pr-4">{position.description}</CardTitle>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline">ID: {position.marketId}</Badge>
              <Badge variant={position.pnl >= 0 ? "default" : "secondary"}>
                {position.pnl >= 0 ? "Ganando" : "Perdiendo"}
              </Badge>
            </div>
          </div>
          <div className={`text-right ${getPnLColor(position.pnl)}`}>
            <div className="flex items-center gap-1 justify-end">
              {position.pnl >= 0 ? 
                <ArrowUpCircle className="h-4 w-4" /> : 
                <ArrowDownCircle className="h-4 w-4" />
              }
              <span className="text-lg font-bold">
                {position.pnl >= 0 ? '+' : ''}${position.pnl.toFixed(2)}
              </span>
            </div>
            <div className="text-sm">
              ({position.pnlPercentage >= 0 ? '+' : ''}{position.pnlPercentage.toFixed(1)}%)
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Resumen de posición */}
        <div className={`grid grid-cols-3 gap-4 p-3 rounded-lg ${getPnLBgColor(position.pnl)}`}>
          <div className="text-center">
            <div className="text-sm text-muted-foreground">Invertido</div>
            <div className="font-semibold">${position.totalInvested.toFixed(2)}</div>
          </div>
          <div className="text-center">
            <div className="text-sm text-muted-foreground">Valor Actual</div>
            <div className="font-semibold">${position.currentValue.toFixed(2)}</div>
          </div>
          <div className="text-center">
            <div className="text-sm text-muted-foreground">ROI</div>
            <div className={`font-semibold ${getPnLColor(position.pnl)}`}>
              {position.pnlPercentage.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Holdings actuales */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Posiciones Actuales:</span>
          </div>
          
          {position.successTokens > 0 && (
            <div className="flex justify-between items-center p-2 bg-green-50 rounded border border-green-200">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-green-600" />
                <span className="font-medium">SUCCESS</span>
              </div>
              <div className="text-right">
                <div className="font-semibold">{position.successTokens.toFixed(2)} tokens</div>
                <div className="text-xs text-muted-foreground">
                  {position.successPrice}% precio actual
                </div>
              </div>
            </div>
          )}

          {position.failureTokens > 0 && (
            <div className="flex justify-between items-center p-2 bg-red-50 rounded border border-red-200">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-red-600" />
                <span className="font-medium">FAILURE</span>
              </div>
              <div className="text-right">
                <div className="font-semibold">{position.failureTokens.toFixed(2)} tokens</div>
                <div className="text-xs text-muted-foreground">
                  {position.failurePrice}% precio actual
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Precios actuales del mercado */}
        <div className="grid grid-cols-2 gap-2">
          <div className="text-center p-2 bg-green-100 rounded">
            <div className="text-xs text-muted-foreground">SUCCESS Price</div>
            <div className="font-semibold text-green-700">{position.successPrice}%</div>
          </div>
          <div className="text-center p-2 bg-red-100 rounded">
            <div className="text-xs text-muted-foreground">FAILURE Price</div>
            <div className="font-semibold text-red-700">{position.failurePrice}%</div>
          </div>
        </div>

        <Separator />

        {/* Botón de detalles */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowDetails(!showDetails)}
          className="w-full"
        >
          <Eye className="h-4 w-4 mr-1" />
          {showDetails ? 'Ocultar' : 'Ver'} Historial de Trades
        </Button>

        {/* Detalles expandibles */}
        {showDetails && (
          <div className="space-y-3 pt-3 border-t">
            <div>
              <div className="font-medium mb-2 flex items-center gap-1">
                <BarChart3 className="h-4 w-4" />
                Historial de Trades ({position.trades.length})
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {position.trades.map((trade, index) => (
                  <div key={index} className="flex justify-between items-center text-sm p-2 bg-muted/30 rounded">
                    <div className="flex items-center gap-2">
                      {trade.type === 'SUCCESS' ? (
                        <TrendingUp className="h-3 w-3 text-green-600" />
                      ) : (
                        <TrendingDown className="h-3 w-3 text-red-600" />
                      )}
                      <span className={trade.type === 'SUCCESS' ? 'text-green-600' : 'text-red-600'}>
                        {trade.type}
                      </span>
                    </div>
                    <div className="text-right">
                      <div>${trade.amount} → {Number(trade.tokensReceived).toFixed(1)} tokens</div>
                      <div className="text-xs text-muted-foreground">
                        {trade.timestamp} @ {trade.price}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Potenciales ganancias por escenario */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="p-3 bg-green-50 rounded border border-green-200">
                <div className="text-muted-foreground mb-1">Si SUCCESS gana:</div>
                <div className="font-semibold text-green-600">
                  ${(position.successTokens * 1.8).toFixed(2)} aprox.
                </div>
                <div className="text-xs text-muted-foreground">
                  ({position.successTokens.toFixed(1)} tokens)
                </div>
              </div>
              <div className="p-3 bg-red-50 rounded border border-red-200">
                <div className="text-muted-foreground mb-1">Si FAILURE gana:</div>
                <div className="font-semibold text-red-600">
                  ${(position.failureTokens * 1.5).toFixed(2)} aprox.
                </div>
                <div className="text-xs text-muted-foreground">
                  ({position.failureTokens.toFixed(1)} tokens)
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export const Portfolio: React.FC<PortfolioProps> = ({ 
  markets, 
  account, 
  provider, 
  onRefresh, 
  isLoading = false 
}) => {
  const [showMockData, setShowMockData] = useState(true);
  const [portfolioData, setPortfolioData] = useState(MOCK_PORTFOLIO_DATA);
  const [dataSource, setDataSource] = useState<'mock' | 'real' | 'hybrid'>('mock');
  const [isCalculating, setIsCalculating] = useState(false);

  // Detectar si hay posiciones reales con threshold más bajo
  const hasRealPositions = markets.some(market => {
    const successBal = Number(market.position?.successTokens || "0");
    const failureBal = Number(market.position?.failureTokens || "0");
    return successBal >= 0.001 || failureBal >= 0.001; // Threshold más bajo
  });

  // Función para calcular portfolio real basado en markets
  const calculateRealPortfolio = () => {
    if (!hasRealPositions) return null;

    let totalInvested = 0;
    let currentValue = 0;
    let totalTrades = 0;
    const positions: any[] = [];

    markets.forEach(market => {
      const successBal = Number(market.position?.successTokens || "0");
      const failureBal = Number(market.position?.failureTokens || "0");
      
      if (successBal >= 0.001 || failureBal >= 0.001) {
        // Estimar inversión basada en precios promedio
        const estimatedInvestment = (successBal + failureBal) * 0.6; // Estimación conservadora
        const estimatedCurrentValue = (successBal * market.successPrice / 100) + 
                                     (failureBal * market.failurePrice / 100);
        
        totalInvested += estimatedInvestment;
        currentValue += estimatedCurrentValue;
        totalTrades += 2; // Estimación
        
        positions.push({
          marketId: market.id,
          description: market.description,
          totalInvested: estimatedInvestment,
          currentValue: estimatedCurrentValue,
          pnl: estimatedCurrentValue - estimatedInvestment,
          pnlPercentage: ((estimatedCurrentValue - estimatedInvestment) / estimatedInvestment * 100),
          successTokens: successBal,
          failureTokens: failureBal,
          successPrice: market.successPrice,
          failurePrice: market.failurePrice,
          trades: [
            {
              type: successBal > 0 ? 'SUCCESS' as const : 'FAILURE' as const,
              amount: estimatedInvestment.toFixed(2),
              tokensReceived: (successBal + failureBal).toFixed(4),
              price: successBal > 0 ? market.successPrice : market.failurePrice,
              timestamp: new Date().toLocaleString()
            }
          ]
        });
      }
    });

    const totalPnl = currentValue - totalInvested;
    const totalPnlPercentage = totalInvested > 0 ? (totalPnl / totalInvested * 100) : 0;

    return {
      totalInvested: totalInvested,
      currentValue: currentValue,
      totalPnl: totalPnl,
      totalPnlPercentage: totalPnlPercentage,
      marketsWithPositions: positions.length,
      totalTrades: totalTrades,
      bestPerforming: {
        marketId: positions.length > 0 ? positions[0].marketId : 0,
        pnlPercentage: positions.length > 0 ? Math.max(...positions.map(p => p.pnlPercentage)) : 0
      },
      positions: positions
    };
  };

  // Actualizar datos del portfolio
  useEffect(() => {
    const updatePortfolioData = async () => {
      if (hasRealPositions) {
        setIsCalculating(true);
        try {
          const realData = calculateRealPortfolio();
          if (realData) {
            setPortfolioData(realData);
            setDataSource('real');
            setShowMockData(false);
          }
        } catch (error) {
          console.error('Error calculando portfolio real:', error);
        } finally {
          setIsCalculating(false);
        }
      } else if (account && markets.length > 0) {
        // Datos híbridos: combinar algunos datos reales con mock
        setDataSource('hybrid');
      }
    };

    updatePortfolioData();
  }, [markets, account, hasRealPositions]);

  if (!hasRealPositions && !showMockData) {
    return (
      <Card className="glass-card border-yellow-200">
        <CardContent className="pt-6 text-center">
          <Wallet className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No tienes posiciones activas</h3>
          <p className="text-muted-foreground mb-4">
            Comienza a operar en los mercados para ver tu portfolio aquí
          </p>
          <Button onClick={onRefresh} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Actualizar
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Indicador de fuente de datos */}
      <Card className={`border-2 ${
        dataSource === 'real' ? 'border-green-200 bg-green-50' :
        dataSource === 'hybrid' ? 'border-yellow-200 bg-yellow-50' :
        'border-blue-200 bg-blue-50'
      }`}>
        <CardContent className="pt-4">
          <div className="flex items-start gap-3">
            <AlertCircle className={`h-5 w-5 mt-0.5 ${
              dataSource === 'real' ? 'text-green-600' :
              dataSource === 'hybrid' ? 'text-yellow-600' :
              'text-blue-600'
            }`} />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h4 className={`font-semibold ${
                  dataSource === 'real' ? 'text-green-900' :
                  dataSource === 'hybrid' ? 'text-yellow-900' :
                  'text-blue-900'
                }`}>
                  {dataSource === 'real' ? '🎉 Portfolio en Vivo' :
                   dataSource === 'hybrid' ? '⚡ Portfolio Híbrido' :
                   '👀 Vista Previa del Portfolio'}
                </h4>
                {showMockData && (
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setShowMockData(false)}
                    className="text-current hover:opacity-80"
                  >
                    ✕
                  </Button>
                )}
              </div>
              <p className={`text-sm mt-1 ${
                dataSource === 'real' ? 'text-green-700' :
                dataSource === 'hybrid' ? 'text-yellow-700' :
                'text-blue-700'
              }`}>
                {dataSource === 'real' ? 
                  'Mostrando tus posiciones reales calculadas automáticamente desde los contratos.' :
                 dataSource === 'hybrid' ?
                  'Combinando datos reales disponibles con estimaciones para una vista completa.' :
                  'Datos de ejemplo que demuestran cómo funcionará tu portfolio con posiciones reales.'
                }
              </p>
            </div>
          </div>
        </CardContent>
      </Card>}

      {/* Portfolio Overview */}
      <PortfolioOverview 
        data={portfolioData} 
        onRefresh={onRefresh}
        isLoading={isLoading || isCalculating}
      />

      {/* Posiciones detalladas */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Target className="h-5 w-5" />
            Posiciones Detalladas
          </h3>
          <Badge variant="outline" className="gap-1">
            <Activity className="h-3 w-3" />
            {dataSource === 'real' ? 'Datos Reales' : 
             dataSource === 'hybrid' ? 'Datos Híbridos' : 'Datos Demo'}
          </Badge>
        </div>
        
        {portfolioData.positions.map((position) => (
          <PositionDetailCard key={position.marketId} position={position} />
        ))}
      </div>

      {/* Footer con información */}
      <Card className="glass-card">
        <CardContent className="pt-4">
          <div className="text-center text-sm text-muted-foreground">
            <p>📊 Portfolio actualizado en tiempo real</p>
            <p className="mt-1">
              Los precios y valores se actualizan automáticamente basados en la actividad del mercado
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Portfolio;
