import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Session, User } from "@supabase/supabase-js";

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
}

const initialState: AuthState = { user: null, session: null, loading: true };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setSession(state, action: PayloadAction<{ session: Session | null }>) {
      state.session = action.payload.session;
      state.user = action.payload.session?.user ?? null;
      state.loading = false;
    },
    clearSession(state) {
      state.session = null;
      state.user = null;
      state.loading = false;
    },
  },
});

export const { setSession, clearSession } = authSlice.actions;
export default authSlice.reducer;
