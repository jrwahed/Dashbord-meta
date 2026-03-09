import { useState, useMemo, useCallback, useEffect } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PageAIBanner } from "@/components/PageAIBanner";
import { useLeadsData } from "@/hooks/useDashboardData";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Users } from "lucide-react";
import { ErrorState } from "@/components/ErrorState";
import type { DropResult } from "@hello-pangea/dnd";
import type { Tables } from "@/integrations/supabase/types";

import { CRMTopBar } from "@/components/crm/CRMTopBar";
import { CRMStatsBar } from "@/components/crm/CRMStatsBar";
import { CRMKanbanBoard } from "@/components/crm/CRMKanbanBoard";
import { CRMTableView } from "@/components/crm/CRMTableView";
import { CRMLeadDrawer } from "@/components/crm/CRMLeadDrawer";
import { CRMAddLeadModal } from "@/components/crm/CRMAddLeadModal";
import { calcLeadScore, type SortOption, type ViewMode } from "@/components/crm/crmUtils";
import { Skeleton } from "@/components/ui/skeleton";

const stageOrder: Record<string, number> = { "جديد": 0, "تم التواصل": 1, "قيد المتابعة": 2, "تم البيع": 3, "خسارة": 4 };

const CRM = () => {
  const { data: leads = [], isLoading, error, refetch } = useLeadsData();
  const { orgId, userRole, userName, user } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [sortBy, setSortBy] = useState<SortOption>("date");
  const [filterAssigned, setFilterAssigned] = useState("all");
  const [filterProject, setFilterProject] = useState("all");
  const [selectedLead, setSelectedLead] = useState<Tables<"leads"> | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  useRealtimeSubscription("leads", ["leads"], "crm-leads-rt");

  const assignedOptions = useMemo(() => [...new Set(leads.map(l => l.assigned_to).filter(Boolean) as string[])], [leads]);
  const projectOptions = useMemo(() => [...new Set(leads.map(l => l.project).filter(Boolean) as string[])], [leads]);

  const roleFilteredLeads = useMemo(() => {
    if (userRole === "sales_rep") {
      const userIdentifier = userName || user?.email?.split("@")[0] || "";
      return leads.filter(l =>
        l.assigned_to?.toLowerCase() === userIdentifier.toLowerCase() ||
        l.assigned_to?.toLowerCase() === user?.email?.toLowerCase()
      );
    }
    return leads;
  }, [leads, userRole, userName, user]);

  const filtered = useMemo(() => {
    let result = roleFilteredLeads;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(l =>
        (l.name || "").toLowerCase().includes(q) ||
        (l.phone || "").toLowerCase().includes(q) ||
        (l.project || "").toLowerCase().includes(q) ||
        (l.source || "").toLowerCase().includes(q)
      );
    }
    if (filterAssigned !== "all") result = result.filter(l => l.assigned_to === filterAssigned);
    if (filterProject !== "all") result = result.filter(l => l.project === filterProject);

    result = [...result].sort((a, b) => {
      if (sortBy === "score") return calcLeadScore(b) - calcLeadScore(a);
      if (sortBy === "date") return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      return (stageOrder[a.status || "جديد"] ?? 99) - (stageOrder[b.status || "جديد"] ?? 99);
    });
    return result;
  }, [roleFilteredLeads, search, filterAssigned, filterProject, sortBy]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["leads"] });

  const onDragEnd = useCallback(async (result: DropResult) => {
    if (!result.destination) return;
    const newStatus = result.destination.droppableId;
    const leadId = result.draggableId;
    if (leads.find(l => l.id === leadId)?.status === newStatus) return;
    const { error } = await supabase.from("leads").update({ status: newStatus }).eq("id", leadId);
    if (error) { toast.error("فشل تحديث الحالة"); return; }
    toast.success("تم تحديث الحالة");
    invalidate();
  }, [leads]);

  const openDrawer = (lead: Tables<"leads">) => {
    setSelectedLead(lead);
    setDrawerOpen(true);
  };

  if (!orgId) {
    return (
      <DashboardLayout title="CRM" subtitle="Lead pipeline management">
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          <span className="ml-3 text-muted-foreground">Loading organization...</span>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="CRM" subtitle="Lead pipeline management">
        <ErrorState message="حدث خطأ أثناء تحميل بيانات الليدز" onRetry={refetch} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="CRM" subtitle="Lead pipeline management">
      <PageAIBanner page="crm" />

      <CRMTopBar
        search={search} onSearchChange={setSearch}
        viewMode={viewMode} onViewModeChange={setViewMode}
        sortBy={sortBy} onSortChange={setSortBy}
        filterAssigned={filterAssigned} onFilterAssignedChange={setFilterAssigned}
        filterProject={filterProject} onFilterProjectChange={setFilterProject}
        assignedOptions={assignedOptions} projectOptions={projectOptions}
        onAddClick={() => setAddOpen(true)}
        hideAssignedFilter={userRole === "sales_rep"}
      />

      <CRMStatsBar leads={roleFilteredLeads} />

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}
        </div>
      ) : filtered.length === 0 && !search && filterAssigned === "all" && filterProject === "all" ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Users className="h-16 w-16 text-muted-foreground/20 mb-4" />
          <p className="text-sm text-muted-foreground" dir="rtl">لا توجد ليدز حتى الآن</p>
        </div>
      ) : viewMode === "kanban" ? (
        <CRMKanbanBoard leads={filtered} isLoading={false} onDragEnd={onDragEnd} onLeadClick={openDrawer} />
      ) : (
        <CRMTableView leads={filtered} onLeadClick={openDrawer} assignedOptions={assignedOptions} userRole={userRole} />
      )}

      <CRMLeadDrawer
        lead={selectedLead}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        assignedOptions={assignedOptions}
      />

      <CRMAddLeadModal
        open={addOpen}
        onOpenChange={setAddOpen}
        orgId={orgId}
        projectOptions={projectOptions}
        assignedOptions={assignedOptions}
      />
    </DashboardLayout>
  );
};

export default CRM;
