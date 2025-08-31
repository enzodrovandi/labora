// components/ui/TradingDashboard.tsx
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  Activity,
  BarChart3,
  Users,
  Clock,
  Wallet,
  Zap
} from "lucide-react";

interface Market {
  id: number;
  address: string;
  description: string;
  state: number;
  rewardAmount: string;
  successPrice: number;
  failurePrice: number;
  isFunded: boolean;
  position?: any;
}

interface TradingDashboardProps {
  markets: Market[];
  account: string;
  balance: string;
  onRefresh: () => void;
  isLoading?: boolean;
}

const MarketCard: React.FC<{ market: Market, onTrade?: (marketId: number, type: 'SUCCESS' | 'FAILURE') => void }> = ({ 
  market, 
  onTrade 
}) => {
  const getStateText = (state: number) => {
    const states = ["Abierto", "En Progreso", "Entregado", "Resuelto"];
    return states[state] || "Desconocido";
  };

  const getStateColor = (state: number) => {
    switch (state) {
      case 0: return "bg-blue-500";
      case 1: return "bg-yellow-500";
      case 2: return "bg-orange-500";
      case 3: return "bg-green-500";
      default: return "bg-gray-500";
    }
  };

  const hasPosition = market.position && (
    Number(market.position.successTokens || "0") > 0 || 
    Number(market.position.failureTokens || "0") > 0
  );

  return (
    <Card className="hover:shadow-lg transition-all duration-300">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1 flex-1 mr-4">
            <CardTitle className="text-lg text-balance">{market.description}</CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={`gap-1 ${getStateColor(market.state)} text-white`}>
                {getStateText(market.state)}
              </Badge>
              <Badge variant="secondary">ID: {market.id}</Badge>
              {hasPosition && <Badge variant="default" className="bg-blue-500">Mi Posición</Badge>}
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{market.rewardAmount}</div>
            <div className="text-xs text-muted-foreground">TUSDC</div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Precios del mercado */}
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-3 rounded-lg bg-green-50 border border-green-200">
            <div className="flex items-center justify-center gap-1 mb-1">
              <TrendingUp className="h-4 w-4 text-green-600" />
              <span className="font-semibold text-green-800">SUCCESS</span>
            </div>
            <div className="text-2xl font-bold text-green-700">{market.successPrice}%</div>
          </div>
          <div className="text-center p-3 rounded-lg bg-red-50 border border-red-200">
            <div className="flex items-center justify-center gap-1 mb-1">
              <TrendingDown className="h-4 w-4 text-red-600" />
              <span className="font-semibold text-red-800">FAILURE</span>
            </div>
            <div className="text-2xl font-bold text-red-700">{market.failurePrice}%</div>
          </div>
        </div>

        {/* Posición actual si existe */}
        {hasPosition && (
          <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
            <div className="text-sm font-medium text-blue-800 mb-2">Mi Posición Actual:</div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {Number(market.position.successTokens || "0") > 0 && (
                <div>
                  <span className="text-green-600">SUCCESS: </span>
                  <span className="font-semibold">{Number(market.position.successTokens).toFixed(2)}</span>
                </div>
              )}
              {Number(market.position.failureTokens || "0") > 0 && (
                <div>
                  <span className="text-red-600">FAILURE: </span>
                  <span className="font-semibold">{Number(market.position.failureTokens).toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Botones de trading */}
        {market.isFunded && (market.state === 0 || market.state === 1) && (
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onTrade?.(market.id, 'SUCCESS')}
              className="text-green-600 border-green-200 hover:bg-green-50"
            >
              <TrendingUp className="h-4 w-4 mr-1" />
              Comprar SUCCESS
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onTrade?.(market.id, 'FAILURE')}
              className="text-red-600 border-red-200 hover:bg-red-50"
            >
              <TrendingDown className="h-4 w-4 mr-1" />
              Comprar FAILURE
            </Button>
          </div>
        )}

        {/* Estado del mercado */}
        <div className="text-xs text-muted-foreground text-center p-2 bg-muted/30 rounded">
          {!market.isFunded ? "⏳ Esperando financiamiento" :
           market.state === 0 ? "🔴 Abierto para trading y aceptación" :
           market.state === 1 ? "🟡 En progreso - Trading activo" :
           market.state === 2 ? "🟠 Trabajo entregado - Esperando resolución" :
           market.state === 3 ? "🟢 Mercado resuelto" : "Estado desconocido"}
        </div>
      </CardContent>
    </Card>
  );
};

export const TradingDashboard: React.FC<TradingDashboardProps> = ({ 
  markets, 
  account, 
  balance,
  onRefresh,
  isLoading = false 
}) => {
  const [selectedTab, setSelectedTab] = useState("all");

  // Estadísticas generales
  const totalMarkets = markets.length;
  const activeMarkets = markets.filter(m => m.isFunded && (m.state === 0 || m.state === 1)).length;
  const marketsWithPositions = markets.filter(m => {
    const hasPos = m.position && (
      Number(m.position.successTokens || "0") > 0 || 
      Number(m.position.failureTokens || "0") > 0
    );
    return hasPos;
  }).length;

  // Filtros de mercados
  const getFilteredMarkets = (filter: string) => {
    switch (filter) {
      case "active":
        return markets.filter(m => m.isFunded && (m.state === 0 || m.state === 1));
      case "my-positions":
        return markets.filter(m => {
          const hasPos = m.position && (
            Number(m.position.successTokens || "0") > 0 || 
            Number(m.position.failureTokens || "0") > 0
          );
          return hasPos;
        });
      case "resolved":
        return markets.filter(m => m.state === 3);
      default:
        return markets;
    }
  };

  const handleTrade = (marketId: number, type: 'SUCCESS' | 'FAILURE') => {
    const amount = prompt(`¿Cuánto quieres invertir en ${type}? (TUSDC)`);
    if (amount && Number(amount) > 0) {
      // Aquí se implementaría la lógica de trading real
      console.log(`Trading ${amount} TUSDC en ${type} para market ${marketId}`);
      alert(`Funcionalidad de trading: ${amount} TUSDC en ${type}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Estadísticas generales */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Dashboard de Trading
          </CardTitle>
          <CardDescription>
            Resumen de mercados y oportunidades de inversión
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-700">{totalMarkets}</div>
              <div className="text-sm text-blue-600">Total Mercados</div>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-700">{activeMarkets}</div>
              <div className="text-sm text-green-600">Activos</div>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-700">{marketsWithPositions}</div>
              <div className="text-sm text-purple-600">Mis Posiciones</div>
            </div>
            <div className="text-center p-3 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-700">{balance}</div>
              <div className="text-sm text-yellow-600">TUSDC Balance</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filtros y lista de mercados */}
      <Card className="glass-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Mercados Disponibles
              </CardTitle>
              <CardDescription>
                Explora y opera en mercados de predicción
              </CardDescription>
            </div>
            <Button 
              onClick={onRefresh} 
              variant="outline" 
              size="sm"
              disabled={isLoading}
              className="gap-2"
            >
              <Activity className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Actualizar
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={selectedTab} onValueChange={setSelectedTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all" className="gap-1">
                <Target className="h-3 w-3" />
                Todos
              </TabsTrigger>
              <TabsTrigger value="active" className="gap-1">
                <Zap className="h-3 w-3" />
                Activos
              </TabsTrigger>
              <TabsTrigger value="my-positions" className="gap-1">
                <Wallet className="h-3 w-3" />
                Mis Posiciones
              </TabsTrigger>
              <TabsTrigger value="resolved" className="gap-1">
                <Clock className="h-3 w-3" />
                Resueltos
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {getFilteredMarkets("all").map((market) => (
                  <MarketCard key={market.id} market={market} onTrade={handleTrade} />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="active" className="mt-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {getFilteredMarkets("active").map((market) => (
                  <MarketCard key={market.id} market={market} onTrade={handleTrade} />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="my-positions" className="mt-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {getFilteredMarkets("my-positions").map((market) => (
                  <MarketCard key={market.id} market={market} onTrade={handleTrade} />
                ))}
              </div>
              {marketsWithPositions === 0 && (
                <div className="text-center py-8">
                  <Wallet className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No tienes posiciones activas</h3>
                  <p className="text-muted-foreground">
                    Comienza a operar en los mercados activos para ver tus posiciones aquí
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="resolved" className="mt-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {getFilteredMarkets("resolved").map((market) => (
                  <MarketCard key={market.id} market={market} />
                ))}
              </div>
            </TabsContent>
          </Tabs>

          {totalMarkets === 0 && (
            <div className="text-center py-8">
              <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No hay mercados disponibles</h3>
              <p className="text-muted-foreground">
                Los mercados aparecerán aquí una vez que se creen
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TradingDashboard;
