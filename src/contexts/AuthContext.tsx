import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

interface AuthState {
  session: Session | null;
  user: User | null;
  orgId: string | null;
  userRole: string | null;
  userName: string | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchOrgData = async () => {
    // Use SECURITY DEFINER RPCs to get org_id and role server-side
    // These bypass RLS and prevent client manipulation
    const [orgResult, roleResult] = await Promise.all([
      supabase.rpc("get_user_org_id"),
      supabase.rpc("get_user_role"),
    ]);

    if (orgResult.data) setOrgId(orgResult.data);
    if (roleResult.data) setUserRole(roleResult.data);
  };

  const fetchUserName = async (userId: string) => {
    // Try to get name from user metadata first, then email
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setUserName(
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split("@")[0] ||
        "User"
      );
    }
  };

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          setTimeout(() => {
            fetchOrgData();
            fetchUserName(session.user.id);
          }, 0);
        } else {
          setOrgId(null);
          setUserRole(null);
          setUserName(null);
        }
        setLoading(false);
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchOrgData();
        fetchUserName(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setOrgId(null);
    setUserRole(null);
    setUserName(null);
  };

  return (
    <AuthContext.Provider value={{ session, user, orgId, userRole, userName, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
