"use client";

import { Layout } from "../components/iris/Layout";
import { pageLoadAnimations } from '../animations';
import { GlassCard } from "../components/iris/GlassCard";
import { GlowBorderCard } from "../components/iris/GlowBorderCard";
import { useEffect, useState } from "react";
import { toast, Toaster } from "sonner";
import { GitBranch, TrendingUp } from "lucide-react";
import api from "../lib/api";
import { PipedriveGuard } from "../contexts/PipedriveGuard";

interface Pipeline {
  id: number;
  name: string;
  totalDeals?: number;
  totalValue?: string;
}

export default function Pipelines() {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPipelines = async () => {
      try {
        setLoading(true);
        const res = await api.get("/pipedrive/pipelines");

        // Data extraction safely
        const data = Array.isArray(res?.data?.data) ? res.data.data : [];

        const normalized = data.map((p: any) => ({
          id: p.id,
          name: p.name,
          totalDeals: p.deals_count || 0,
          totalValue: p.value?.format_value || "0",
        }));

        setPipelines(normalized);
      } catch (err) {
        console.error("Failed to load pipelines:", err);
        toast.error("Failed to load pipelines");
      } finally {
        setLoading(false);
      }
    };

    loadPipelines();
  }, []);

  return (
    <PipedriveGuard>
      <Layout>
        <Toaster
          position="top-right"
          theme="dark"
          duration={2000}
          richColors
          expand={false}
          toastOptions={{
            style: {
              background: 'rgba(255, 255, 255, 0.03)',
              backdropFilter: 'blur(15px) saturate(180%)',
              WebkitBackdropFilter: 'blur(15px) saturate(180%)',
              border: '1px solid rgba(168, 85, 247, 0.2)',
              borderTop: '1px solid rgba(168, 85, 247, 0.4)',
              color: '#efeff1',
              fontSize: '13px',
              letterSpacing: '0.02em',
              borderRadius: '12px',
              boxShadow: '0 10px 30px -5px rgba(0, 0, 0, 0.5), 0 0 15px rgba(168, 85, 247, 0.1)',
              padding: '12px 20px',
            },
          }}
        />
        {/* Header - Wahi purane effects */}
        <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 sm:mb-8 ${pageLoadAnimations.header}`}>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-3">
              <GitBranch className="w-6 h-6 sm:w-8 sm:h-8 text-accent" />
              Pipelines
            </h1>
          </div>
        </div>

        {/* Loading and Content */}
        {loading ? (
          <div className="flex items-center justify-center min-h-[40vh]">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent"></div>
          </div>
        ) : (
          <>
            <div className="space-y-6">
              {pipelines.map((pipeline, index) => {
                const { className, style } = pageLoadAnimations.gridItem(index, 0.1, 0.1);
                return (
                  <GlowBorderCard key={pipeline.id} className={className} style={style}>
                    <GlassCard className="p-6" hover={false}>
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-accent/10 flex items-center justify-center border border-accent/30">
                          <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6 text-accent" />
                        </div>
                        <div>
                          <h3 className="font-display text-xl font-bold">{pipeline.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {pipeline.totalDeals} deals • {pipeline.totalValue} total value
                          </p>
                        </div>
                      </div>
                    </GlassCard>
                  </GlowBorderCard>
                );
              })}
            </div>

            {pipelines.length === 0 && (
              <div className="text-center py-12 animate-fade-in">
                <GitBranch className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No pipelines found</p>
              </div>
            )}
          </>
        )}
      </Layout>
    </PipedriveGuard>
  );
}