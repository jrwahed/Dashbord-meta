import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Trash2, UserPlus, MoreHorizontal, Eye, Phone, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { stages, calcLeadScore, getScoreColor, defaultSalesReps, timeAgo } from "./crmUtils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import type { Tables } from "@/integrations/supabase/types";

interface Props {
  leads: Tables<"leads">[];
  onLeadClick: (lead: Tables<"leads">) => void;
  assignedOptions: string[];
  userRole?: string | null;
}

export function CRMTableView({ leads, onLeadClick, assignedOptions, userRole }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkAssign, setBulkAssign] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const allReps = [...new Set([...defaultSalesReps, ...assignedOptions])];
  const allSelected = selected.size === leads.length && leads.length > 0;

  const toggleAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(leads.map(l => l.id)));
  };

  const toggleOne = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  };

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["leads"] });

  const updateField = async (id: string, field: string, value: string) => {
    const { error } = await supabase.from("leads").update({ [field]: value }).eq("id", id);
    if (error) { toast.error("Update failed"); return; }
    if (field === "assigned_to") toast.success(`تم تعيين الليد لـ ${value}`);
    invalidate();
  };

  const deleteLead = async () => {
    if (!deleteId) return;
    const { error } = await supabase.from("leads").delete().eq("id", deleteId);
    if (error) { toast.error("Delete failed"); return; }
    toast.success("Lead deleted");
    setDeleteId(null);
    invalidate();
  };

  const bulkDelete = async () => {
    if (selected.size === 0) return;
    const ids = Array.from(selected);
    const { error } = await supabase.from("leads").delete().in("id", ids);
    if (error) { toast.error("Delete failed"); return; }
    toast.success(`${ids.length} leads deleted`);
    setSelected(new Set());
    invalidate();
  };

  const bulkAssignTo = async () => {
    if (selected.size === 0 || !bulkAssign) return;
    const ids = Array.from(selected);
    const { error } = await supabase.from("leads").update({ assigned_to: bulkAssign }).in("id", ids);
    if (error) { toast.error("Assign failed"); return; }
    toast.success(`${ids.length} leads assigned`);
    setSelected(new Set());
    setBulkAssign("");
    invalidate();
  };

  const getStage = (status: string | null) => stages.find(s => s.id === (status || "جديد"));

  return (
    <div>
      {/* Bulk Actions */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 mb-3 p-3 bg-primary/5 border border-primary/20 rounded-lg">
          <span className="text-sm font-medium text-primary">{selected.size} selected</span>
          <Select value={bulkAssign} onValueChange={setBulkAssign}>
            <SelectTrigger className="w-[160px] h-8">
              <UserPlus className="h-3.5 w-3.5 mr-1" />
              <SelectValue placeholder="Assign to..." />
            </SelectTrigger>
            <SelectContent>
              {allReps.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
          {bulkAssign && <Button size="sm" onClick={bulkAssignTo}>Assign</Button>}
          {userRole === "owner" && (
            <Button size="sm" variant="destructive" onClick={bulkDelete} className="ml-auto gap-1.5">
              <Trash2 className="h-3.5 w-3.5" />Delete
            </Button>
          )}
        </div>
      )}

      <div className="border border-border rounded-xl overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/40 hover:bg-secondary/40">
              <TableHead className="w-10"><Checkbox checked={allSelected} onCheckedChange={toggleAll} /></TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Phone</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Project</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Assigned To</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Score</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Created</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leads.map(lead => {
              const score = calcLeadScore(lead);
              const sc = getScoreColor(score);
              const stage = getStage(lead.status);
              return (
                <TableRow key={lead.id} className="hover:bg-secondary/20 transition-colors group">
                  <TableCell onClick={e => e.stopPropagation()}>
                    <Checkbox checked={selected.has(lead.id)} onCheckedChange={() => toggleOne(lead.id)} />
                  </TableCell>
                  <TableCell className="cursor-pointer" onClick={() => onLeadClick(lead)}>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-background border border-border flex items-center justify-center text-xs font-bold text-primary shrink-0">
                        {(lead.name || "?").charAt(0)}
                      </div>
                      <span className="font-medium text-foreground text-sm">{lead.name || "—"}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {lead.phone ? (
                      <a href={`tel:${lead.phone}`} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                        {lead.phone}
                      </a>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{lead.project || "—"}</TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <Select value={lead.status || "جديد"} onValueChange={v => updateField(lead.id, "status", v)}>
                      <SelectTrigger className="h-7 w-[140px] text-xs border-none bg-transparent hover:bg-secondary/50 transition-colors">
                        <div className="flex items-center gap-2">
                          <div className={cn("w-2 h-2 rounded-full shrink-0", stage?.dotColor)} />
                          <SelectValue />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        {stages.map(s => (
                          <SelectItem key={s.id} value={s.id}>
                            <div className="flex items-center gap-2">
                              <div className={cn("w-2 h-2 rounded-full", s.dotColor)} />
                              {s.label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <Select value={lead.assigned_to || ""} onValueChange={v => updateField(lead.id, "assigned_to", v)}>
                      <SelectTrigger className="h-7 w-[130px] text-xs border-none bg-transparent hover:bg-secondary/50 transition-colors">
                        <SelectValue placeholder="—" />
                      </SelectTrigger>
                      <SelectContent>
                        {allReps.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <span className={cn("text-xs font-bold px-2.5 py-1 rounded-full", sc.bg, sc.text)}>{score}</span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{timeAgo(lead.created_at)}</TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onLeadClick(lead)} className="gap-2">
                          <Eye className="h-3.5 w-3.5" />View Details
                        </DropdownMenuItem>
                        {lead.phone && (
                          <>
                            <DropdownMenuItem asChild className="gap-2">
                              <a href={`tel:${lead.phone}`}><Phone className="h-3.5 w-3.5" />Call</a>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild className="gap-2">
                              <a href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer">
                                <MessageCircle className="h-3.5 w-3.5" />WhatsApp
                              </a>
                            </DropdownMenuItem>
                          </>
                        )}
                        {userRole === "owner" && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => setDeleteId(lead.id)} className="gap-2 text-destructive focus:text-destructive">
                              <Trash2 className="h-3.5 w-3.5" />Delete
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
            {leads.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-16 text-muted-foreground">No leads found</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Lead?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={deleteLead} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
