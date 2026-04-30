import { useEffect, type ReactNode } from "react";
import { Provider } from "react-redux";
import { store } from "@/store";
import { useAppDispatch } from "@/store/hooks";
import { setSession, clearSession } from "@/store/authSlice";
import { supabase } from "@/integrations/supabase/client";
import { Toaster } from "@/components/ui/sonner";

function AuthBootstrap({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    // Set listener BEFORE getSession (per Supabase guidelines)
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      if (session) dispatch(setSession({ session }));
      else dispatch(clearSession());
    });
    supabase.auth.getSession().then(({ data }) => {
      dispatch(setSession({ session: data.session }));
    });
    return () => sub.subscription.unsubscribe();
  }, [dispatch]);
  return <>{children}</>;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <AuthBootstrap>{children}</AuthBootstrap>
      <Toaster richColors position="top-right" />
    </Provider>
  );
}
