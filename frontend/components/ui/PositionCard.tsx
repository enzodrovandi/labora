// components/PositionCard.tsx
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
  AlertCircle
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

interface PositionCardProps {
  market: Market;
  account: string;
  provider: any;
  onUpdatePosition?: (marketId: number, position: Position) => void;
}

export const PositionCard: React.FC<PositionCardProps> = ({ 
  market, 
  account, 
  provider,
  onUpdatePosition 
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [position, setPosition] = useState<Position | null>(market.position || null);

  // Función para actualizar la posición desde el contrato
  const updatePositionFromContract = async () => {
    if (!provider || !account) return;

    setIsUpdating(true);
    try {
      // Aquí implementarías la lógica para leer del contrato
      // Esto es un ejemplo de cómo se vería:
      
      const TaskMarket = await import("@/lib/abis/TaskMarket.json");
      const { ethers } = await import("ethers");
      
      const taskMarket = new ethers.Contract(market.address, TaskMarket.abi, provider);
      
      // Obtener información de posición completa
      const [
        positionInfo,
        successBalance,
        failureBalance,
        userTrades
      ] = await Promise.all([
        taskMarket.getUserPositionInfo(account),
        taskMarket.successToken().then((addr: string) => 
          new ethers.Contract(addr, ["function balanceOf(address) view returns (uint256)"], provider)
            .balanceOf(account)
        ),
        taskMarket.failureToken().then((addr: string) => 
          new ethers.Contract(addr, ["function balanceOf(address) view returns (uint256)"], provider)
            .balanceOf(account)
        ),
        taskMarket.getUserTrades(account).catch(() => [])
      ]);

      const successTokens = ethers.formatUnits(successBalance, 6);
      const failureTokens = ethers.formatUnits(failureBalance, 6);
      
      // Calcular valores actuales
      let successValue = "0";
      let failureValue = "0";
      
      if (Number(successTokens) > 0) {
        const sellPrice = await taskMarket.calculateTokenSellPrice(successBalance, true);
        successValue = ethers.formatUnits(sellPrice, 6);
      }
      
      if (Number(failureTokens) > 0) {
        const sellPrice = await taskMarket.calculateTokenSellPrice(failureBalance, false);
        failureValue = ethers.formatUnits(sellPrice, 6);
      }

      const totalCurrentValue = Number(successValue) + Number(failureValue);
      const totalInvested = Number(ethers.formatUnits(positionInfo.position.totalInvested, 6));
      const pnl = totalCurrentValue - totalInvested;
      const pnlPercentage = totalInvested > 0 ? ((pnl / totalInvested) * 100) : 0;

      // Procesar trades
      const processedTrades: Trade[] = userTrades.map((trade: any) => ({
        type: trade.isSuccess ? 'SUCCESS' : 'FAILURE',
        amount: ethers.formatUnits(trade.amountSpent, 6),
        tokensReceived: ethers.formatUnits(trade.tokensReceived, 6),
        price: Number(trade.price) / 100, // Convertir de basis points
        timestamp: new Date(Number(trade.timestamp) * 1000).toLocaleString(),
        txHash: trade.txHash || undefined
      }));

      const updatedPosition: Position = {
        hasPosition: Number(successTokens) > 0 || Number(failureTokens) > 0,
        successTokens,
        failureTokens,
        totalInvested: totalInvested.toFixed(2),
        currentValue: totalCurrentValue.toFixed(2),
        pnl: pnl.toFixed(2),
        pnlPercentage: pnlPercentage.toFixed(1),
        averageSuccessPrice: Number(positionInfo.position.averageSuccessPrice) / 10000, // De basis points
        averageFailurePrice: Number(positionInfo.position.averageFailurePrice) / 10000,
        trades: processedTrades,
        lastUpdated: Date.now()
      };

      setPosition(updatedPosition);
      if (onUpdatePosition) {
        onUpdatePosition(market.id, updatedPosition);
      }

    } catch (error) {
      console.error("Error actualizando posición:", error);
    } finally {
      setIsUpdating(false);
    }
  };

  // Auto-actualizar cada 30 segundos si hay posición
  useEffect(() => {
    if (!position?.hasPosition) return;

    const interval = setInterval(() => {
      updatePositionFromContract();
    }, 30000);

    return () => clearInterval(interval);
  }, [position?.hasPosition, account, provider]);

  // Actualizar al montar el componente
  useEffect(() => {
    if (account && provider) {
      updatePositionFromContract();
    }
  }, [account, provider, market.address]);

  if (!position?.hasPosition) return null;

  const getPnLColor = (pnl: string) => {
    return Number(pnl) >= 0 ? 'text-green-600' : 'text-red-600';
  };

  const getPnLIcon = (pnl: string) => {
    return Number(pnl) >= 0 ? <ArrowUpCircle className="h-4 w-4" /> : <ArrowDownCircle className="h-4 w-4" />;
  };

  const getPnLBgColor = (pnl: string) => {
    return Number(pnl) >= 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200';
  };

  return (
    <Card className={`border-l-4 ${Number(position.pnl) >= 0 ? 'border-l-green-500' : 'border-l-red-500'}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg text-balance pr-4">{market.description}</CardTitle>
            <CardDescription className="flex items-center gap-2 mt-1">
              <Badge variant="outline">ID: {market.id}</Badge>
              <Badge variant="secondary">{market.rewardAmount} TUSDC</Badge>
              <Badge variant={position.lastUpdated && Date.now() - position.lastUpdated < 60000 ? "default" : "outline"}>
                {position.lastUpdated ? "Actualizado" : "Sin actualizar"}
              </Badge>
            </CardDescription>
          </div>
          <div className={`text-right ${getPnLColor(position.pnl)}`}>
            <div className="flex items-center gap-1 justify-end">
              {getPnLIcon(position.pnl)}
              <span className="text-lg font-bold">
                {Number(position.pnl) >= 0 ? '+' : ''}${position.pnl}
              </span>
            </div>
            <div className="text-sm">
              ({Number(position.pnlPercentage) >= 0 ? '+' : ''}{position.pnlPercentage}%)
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Alerta si no está actualizado */}
        {position.lastUpdated && Date.now() - position.lastUpdated > 120000 && (
          <div className="flex items-center gap-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
            <AlertCircle className="h-4 w-4" />
            <span>Los datos pueden estar desactualizados</span>
          </div>
        )}

        {/* Resumen de posición */}
        <div className={`grid grid-cols-3 gap-4 p-3 rounded-lg ${getPnLBgColor(position.pnl)}`}>
          <div className="text-center">
            <div className="text-sm text-muted-foreground">Invertido</div>
            <div className="font-semibold">${position.totalInvested}</div>
          </div>
          <div className="text-center">
            <div className="text-sm text-muted-foreground">Valor Actual</div>
            <div className="font-semibold">${position.currentValue}</div>
          </div>
          <div className="text-center">
            <div className="text-sm text-muted-foreground">ROI</div>
            <div className={`font-semibold ${getPnLColor(position.pnl)}`}>
              {position.pnlPercentage}%
            </div>
          </div>
        </div>

        {/* Holdings actuales */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Posiciones Actuales:</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={updatePositionFromContract}
              disabled={isUpdating}
              className="h-6 px-2"
            >
              <RefreshCw className={`h-3 w-3 ${isUpdating ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          
          {Number(position.successTokens) > 0 && (
            <div className="flex justify-between items-center p-2 bg-green-50 rounded border border-green-200">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-green-600" />
                <span className="font-medium">SUCCESS</span>
              </div>
              <div className="text-right">
                <div className="font-semibold">{Number(position.successTokens).toFixed(2)} tokens</div>
                <div className="text-xs text-muted-foreground">
                  Avg: ${position.averageSuccessPrice.toFixed(3)}
                </div>
              </div>
            </div>
          )}

          {Number(position.failureTokens) > 0 && (
            <div className="flex justify-between items-center p-2 bg-red-50 rounded border border-red-200">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-red-600" />
                <span className="font-medium">FAILURE</span>
              </div>
              <div className="text-right">
                <div className="font-semibold">{Number(position.failureTokens).toFixed(2)} tokens</div>
                <div className="text-xs text-muted-foreground">
                  Avg: ${position.averageFailurePrice.toFixed(3)}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Precios actuales del mercado */}
        <div className="grid grid-cols-2 gap-2">
          <div className="text-center p-2 bg-green-100 rounded">
            <div className="text-xs text-muted-foreground">SUCCESS Price</div>
            <div className="font-semibold text-green-700">{market.successPrice}%</div>
          </div>
          <div className="text-center p-2 bg-red-100 rounded">
            <div className="text-xs text-muted-foreground">FAILURE Price</div>
            <div className="font-semibold text-red-700">{market.failurePrice}%</div>
          </div>
        </div>

        <Separator />

        {/* Botones de acción */}
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDetails(!showDetails)}
            className="flex-1"
          >
            <Eye className="h-4 w-4 mr-1" />
            {showDetails ? 'Ocultar' : 'Ver'} Detalles
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-1"
            onClick={() => {
              // Navegar o abrir modal de trading
              window.location.hash = `#market-${market.id}`;
            }}
          >
            <Activity className="h-4 w-4" />
            Tradear
          </Button>
        </div>

        {/* Detalles expandibles */}
        {showDetails && (
          <div className="space-y-3 pt-3 border-t">
            {/* Historial de trades */}
            {position.trades.length > 0 && (
              <div>
                <div className="font-medium mb-2 flex items-center gap-1">
                  <BarChart3 className="h-4 w-4" />
                  Historial de Trades ({position.trades.length})
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {position.trades.slice(-10).reverse().map((trade, index) => (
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
                          {trade.timestamp} @ {(trade.price * 100).toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  ))}
                  {position.trades.length > 10 && (
                    <div className="text-center text-xs text-muted-foreground py-1">
                      Mostrando los últimos 10 trades
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Potenciales ganancias por escenario */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="p-3 bg-green-50 rounded border border-green-200">
                <div className="text-muted-foreground mb-1">Si SUCCESS gana:</div>
                <div className="font-semibold text-green-600">
                  ${(Number(position.successTokens) * Number(market.rewardAmount) * market.successPrice / 10000).toFixed(2)}
                </div>
                <div className="text-xs text-muted-foreground">
                  ({Number(position.successTokens).toFixed(1)} tokens)
                </div>
              </div>
              <div className="p-3 bg-red-50 rounded border border-red-200">
                <div className="text-muted-foreground mb-1">Si FAILURE gana:</div>
                <div className="font-semibold text-red-600">
                  ${(Number(position.failureTokens) * Number(market.rewardAmount) * market.failurePrice / 10000).toFixed(2)}
                </div>
                <div className="text-xs text-muted-foreground">
                  ({Number(position.failureTokens).toFixed(1)} tokens)
                </div>
              </div>
            </div>

            {/* Métricas adicionales */}
            <div className="grid grid-cols-2 gap-4 text-xs text-muted-foreground">
              <div>
                <span>Número de trades: </span>
                <span className="font-medium">{position.trades.length}</span>
              </div>
              <div>
                <span>Última actualización: </span>
                <span className="font-medium">
                  {position.lastUpdated 
                    ? new Date(position.lastUpdated).toLocaleTimeString()
                    : 'Nunca'
                  }
                </span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PositionCard;