import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Plus, Download, Copy, Check, Trash2, Code2, FileJson, Save } from "lucide-react";

interface TeamMember {
  email: string;
  role: string;
}

const Settings = () => {
  const { user, userRole, loading } = useAuth();

  // SQL Generator state
  const [companyName, setCompanyName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [members, setMembers] = useState<TeamMember[]>([{ email: "", role: "sales_rep" }]);
  const [generatedSQL, setGeneratedSQL] = useState("");
  const [sqlCopied, setSqlCopied] = useState(false);

  // n8n state
  const [orgId, setOrgId] = useState("");
  const [clientId, setClientId] = useState("");
  const [sheetId, setSheetId] = useState("");

  // General settings
  const [dealValue, setDealValue] = useState(() => localStorage.getItem("sky_deal_value") || "500000");
  const [language, setLanguage] = useState(() => localStorage.getItem("sky_language") || "ar");

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Role-based access: only owner can access Settings
  if (!user || userRole !== "owner") {
    return <Navigate to="/" replace />;
  }

  const addMemberRow = () => {
    if (members.length >= 10) return;
    setMembers([...members, { email: "", role: "sales_rep" }]);
  };

  const removeMemberRow = (idx: number) => setMembers(members.filter((_, i) => i !== idx));

  const updateMember = (idx: number, field: keyof TeamMember, value: string) => {
    const updated = [...members];
    updated[idx] = { ...updated[idx], [field]: value };
    setMembers(updated);
  };

  const handleGenerateSQL = () => {
    if (!companyName.trim() || !ownerEmail.trim()) {
      toast.error("اسم الشركة والإيميل مطلوبين");
      return;
    }

    const validMembers = members.filter(m => m.email.trim());
    const escapeSql = (s: string) => s.replace(/'/g, "''");

    let sql = `-- =====================\n`;
    sql += `-- إضافة عميل: ${companyName}\n`;
    sql += `-- =====================\n\n`;

    sql += `-- 1) إنشاء المنظمة\n`;
    sql += `INSERT INTO organizations (name, client_email)\nVALUES ('${escapeSql(companyName.trim())}', '${escapeSql(ownerEmail.trim())}')\nRETURNING id;\n\n`;

    sql += `-- 2) إنشاء العميل\n`;
    sql += `INSERT INTO clients (name, email)\nVALUES ('${escapeSql(companyName.trim())}', '${escapeSql(ownerEmail.trim())}')\nRETURNING id;\n\n`;

    sql += `-- =====================\n`;
    sql += `-- بعد ما تاخد الـ IDs من فوق، استبدل '[ORG_ID]' و '[CLIENT_ID]' بالقيم الفعلية\n`;
    sql += `-- =====================\n\n`;

    if (validMembers.length > 0) {
      sql += `-- 3) إضافة أعضاء الفريق\n`;
      validMembers.forEach((m, i) => {
        sql += `-- عضو ${i + 1}: ${m.email} (${m.role})\n`;
        sql += `INSERT INTO organization_members (user_id, org_id, role, member_type)\nSELECT id, '[ORG_ID]', '${escapeSql(m.role)}', 'team'\nFROM auth.users WHERE email = '${escapeSql(m.email.trim())}';\n\n`;
      });
    }

    sql += `-- =====================\n`;
    sql += `-- تم! افتح Supabase SQL Editor والصق الكود ده\n`;
    sql += `-- =====================`;

    setGeneratedSQL(sql);
  };

  const handleCopySQL = () => {
    navigator.clipboard.writeText(generatedSQL);
    setSqlCopied(true);
    toast.success("تم نسخ الـ SQL!");
    setTimeout(() => setSqlCopied(false), 2000);
  };

  const handleDownloadWorkflow = () => {
    if (!orgId.trim() || !clientId.trim()) {
      toast.error("ORG_ID و CLIENT_ID مطلوبين");
      return;
    }
    const workflow = {
      name: `Sky Leads — ${companyName || "Client"}`,
      nodes: [],
      connections: {},
      settings: {
        ORG_ID: orgId.trim(),
        CLIENT_ID: clientId.trim(),
        SHEET_ID: sheetId.trim() || "0",
      },
      meta: { generatedAt: new Date().toISOString() },
    };
    const blob = new Blob([JSON.stringify(workflow, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sky-leads-${(companyName || "client").toLowerCase().replace(/\s+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تحميل الـ Workflow!");
  };

  const handleSaveSettings = () => {
    localStorage.setItem("sky_deal_value", dealValue);
    localStorage.setItem("sky_language", language);
    toast.success("تم حفظ الإعدادات!");
  };

  return (
    <DashboardLayout title="Settings" subtitle="Admin panel & app configuration">
      <Tabs defaultValue="onboarding" className="space-y-6" dir="rtl">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="onboarding">إضافة عميل</TabsTrigger>
          <TabsTrigger value="general">الإعدادات</TabsTrigger>
        </TabsList>

        {/* Tab 1: SQL Generator */}
        <TabsContent value="onboarding" className="space-y-6">
          <Card className="border-border">
            <CardHeader className="pb-4">
              <CardTitle className="text-base flex items-center gap-2">
                <Code2 className="h-4 w-4 text-primary" />
                SQL Generator — إنشاء عميل جديد
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input placeholder="اسم الشركة" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                <Input placeholder="إيميل المالك" type="email" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} />
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">أعضاء الفريق</p>
                {members.map((m, i) => (
                  <div key={i} className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                    <Input placeholder="إيميل العضو" value={m.email} onChange={(e) => updateMember(i, "email", e.target.value)} className="flex-1 min-w-[180px]" />
                    <Select value={m.role} onValueChange={(v) => updateMember(i, "role", v)}>
                      <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="owner">Owner</SelectItem>
                        <SelectItem value="marketing_manager">Marketing Manager</SelectItem>
                        <SelectItem value="sales_manager">Sales Manager</SelectItem>
                        <SelectItem value="team_leader">Team Leader</SelectItem>
                        <SelectItem value="sales_rep">Sales Rep</SelectItem>
                      </SelectContent>
                    </Select>
                    {members.length > 1 && (
                      <button onClick={() => removeMemberRow(i)} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
                {members.length < 10 && (
                  <Button variant="outline" size="sm" onClick={addMemberRow}>
                    <Plus className="h-4 w-4 mr-1" /> إضافة عضو
                  </Button>
                )}
              </div>

              <Button onClick={handleGenerateSQL} className="bg-primary text-primary-foreground">
                <Code2 className="h-4 w-4 mr-1" /> Generate SQL
              </Button>

              {generatedSQL && (
                <div className="space-y-3">
                  <div className="relative">
                    <pre className="bg-[hsl(var(--card))] border border-border rounded-lg p-4 text-xs font-mono text-foreground overflow-x-auto max-h-[400px] overflow-y-auto whitespace-pre-wrap leading-relaxed">
                      {generatedSQL}
                    </pre>
                    <Button
                      size="sm"
                      variant="outline"
                      className="absolute top-2 left-2"
                      onClick={handleCopySQL}
                    >
                      {sqlCopied ? <Check className="h-3.5 w-3.5 mr-1" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
                      {sqlCopied ? "تم النسخ" : "Copy SQL"}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="pb-4">
              <CardTitle className="text-base flex items-center gap-2">
                <FileJson className="h-4 w-4 text-primary" />
                n8n Workflow Generator
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Input placeholder="ORG_ID" value={orgId} onChange={(e) => setOrgId(e.target.value)} dir="ltr" />
                <Input placeholder="CLIENT_ID" value={clientId} onChange={(e) => setClientId(e.target.value)} dir="ltr" />
                <Input placeholder="Sheet ID" value={sheetId} onChange={(e) => setSheetId(e.target.value)} dir="ltr" />
              </div>
              <Button onClick={handleDownloadWorkflow} variant="outline">
                <Download className="h-4 w-4 mr-1" /> Download Workflow JSON
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: General Settings */}
        <TabsContent value="general" className="space-y-6">
          <Card className="border-border">
            <CardHeader className="pb-4">
              <CardTitle className="text-base">الإعدادات العامة</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">قيمة الصفقة الافتراضية (EGP)</label>
                <Input type="number" value={dealValue} onChange={(e) => setDealValue(e.target.value)} className="max-w-xs" dir="ltr" />
                <p className="text-xs text-muted-foreground">تُستخدم في حسابات الإيرادات في التقارير</p>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">لغة التطبيق</label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="max-w-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ar">العربية</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleSaveSettings} className="bg-primary text-primary-foreground">
                <Save className="h-4 w-4 mr-1" /> Save Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
};

export default Settings;
