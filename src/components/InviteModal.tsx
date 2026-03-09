import { useState } from "react";
import { UserPlus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function InviteModal() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const handleSend = () => {
    if (!name || !email || !role) return;
    setSent(true);
    setTimeout(() => {
      setOpen(false);
      setTimeout(() => {
        setSent(false);
        setName("");
        setEmail("");
        setRole("");
        setMessage("");
      }, 300);
    }, 2000);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 border-primary/30 text-primary hover:bg-primary/10 h-8 text-xs">
          <UserPlus className="h-3.5 w-3.5" />
          Invite
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card border-border sm:max-w-md">
        {sent ? (
          <div className="flex flex-col items-center justify-center py-10 animate-fade-in-up">
            <div className="w-16 h-16 rounded-full bg-success/15 border border-success/30 flex items-center justify-center mb-4">
              <Check className="h-8 w-8 text-success" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">Invitation sent!</h3>
            <p className="text-sm text-muted-foreground">Invitation sent to {email}</p>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-foreground">Invite Team Member</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              {/* Avatar placeholder */}
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-secondary border-2 border-dashed border-border flex items-center justify-center cursor-pointer hover:border-primary/30 transition-colors">
                  <UserPlus className="h-6 w-6 text-muted-foreground" />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Full Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full h-10 bg-secondary border border-border rounded-lg px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Email</label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john@company.com"
                  type="email"
                  className="w-full h-10 bg-secondary border border-border rounded-lg px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Role</label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger className="bg-secondary border-border text-sm">
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="owner">Owner — Full access</SelectItem>
                    <SelectItem value="manager">Marketing Manager — Campaigns & Analytics</SelectItem>
                    <SelectItem value="sales">Sales Rep — Leads & CRM only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Personal message (optional)</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Welcome to the team..."
                  rows={2}
                  className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 resize-none"
                />
              </div>

              <Button
                onClick={handleSend}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                disabled={!name || !email || !role}
              >
                Send Invitation
              </Button>
              <p className="text-[10px] text-center text-muted-foreground">Invitation will be sent via email</p>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
