"use client";

import { Layout } from "../components/iris/Layout";
import { pageLoadAnimations } from '../animations';
import { GlassCard } from "../components/iris/GlassCard";
import { GlowBorderCard } from "../components/iris/GlowBorderCard";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { GitBranch, TrendingUp, DollarSign } from "lucide-react";
import api from "../lib/api";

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
        const res = await api.get("/pipedrive/pipelines");
        console.log(res.data.data)
        const data = Array.isArray(res?.data?.data) ? res.data.data : [];

        // normalize pipelines
        const normalized = data.map((p: any) => ({
          id: p.id,
          name: p.name,
          totalDeals: p.totalDeals || 0,
          totalValue: p.totalValue || "0",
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

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Header */}
      <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 sm:mb-8 ${pageLoadAnimations.header}`}>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-3">
            <GitBranch className="w-6 h-6 sm:w-8 sm:h-8 text-accent" />
            Pipelines
          </h1>
        </div>
      </div>

      {/* Pipelines */}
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
        <div className="text-center py-12">
          <GitBranch className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No pipelines found</p>
        </div>
      )}
    </Layout>
  );
}
